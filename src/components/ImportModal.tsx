import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Upload, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertCircle, 
  AlertTriangle,
  Loader2, 
  Info,
  Trash2,
  Lock,
  Eye,
  ChevronRight
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (contacts: any[]) => Promise<void>;
  isAdmin: boolean;
}

interface FailedRow {
  rowNumber: number;
  name: string;
  email: string;
  reason: string;
  rawData: Record<string, string>;
}

export const ImportModal: React.FC<ImportModalProps> = ({
  isOpen,
  onClose,
  onImport,
  isAdmin
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsedContacts, setParsedContacts] = useState<any[]>([]);
  const [failedRows, setFailedRows] = useState<FailedRow[]>([]);
  const [selectedErrorRow, setSelectedErrorRow] = useState<FailedRow | null>(null);
  const [skippedRowCount, setSkippedRowCount] = useState(0);
  const [isImporting, setIsImporting] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [headersMatched, setHeadersMatched] = useState<Record<string, string>>({});

  const [importStep, setImportStep] = useState<'upload' | 'mapping' | 'preview'>('upload');
  const [rawFileHeaders, setRawFileHeaders] = useState<string[]>([]);
  const [rawDataRows, setRawDataRows] = useState<any[][]>([]);
  const [userMappings, setUserMappings] = useState<Record<string, string>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);

  const INTERNAL_FIELDS = [
    { id: 'name', label: 'Name (Short)', required: true },
    { id: 'fullName', label: 'Full Name', required: true },
    { id: 'company', label: 'Company', required: true },
    { id: 'email', label: 'Email', required: true },
    { id: 'phone', label: 'Phone', required: false },
    { id: 'linkedin', label: 'LinkedIn', required: false },
    { id: 'active', label: 'Active', required: false },
  ];

  // Clear state when modal opens or closes
  useEffect(() => {
    if (isOpen) {
      setImportStep('upload');
      setRawFileHeaders([]);
      setRawDataRows([]);
      setUserMappings({});
      setSelectedFile(null);
      setIsDragOver(false);
      setIsParsing(false);
      setParseError(null);
      setParsedContacts([]);
      setFailedRows([]);
      setSelectedErrorRow(null);
      setSkippedRowCount(0);
      setIsImporting(false);
      setUploadedFileName('');
      setHeadersMatched({});
    }
  }, [isOpen]);


  // Escape key listener to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const mapHeaderToField = (header: string): string | null => {
    const h = header.toLowerCase().replace(/[\s_-]/g, '');
    if (['name', 'contactname', 'recruitername', 'firstname', 'recruiter'].includes(h)) return 'name';
    if (['fullname', 'fullname', 'contactfullname', 'displayname'].includes(h)) return 'fullName';
    if (['company', 'companyname', 'organisation', 'organization', 'employer', 'workplace'].includes(h)) return 'company';
    if (['email', 'emailaddress', 'mail', 'workemail', 'emailid', 'e-mail'].includes(h)) return 'email';
    if (['phone', 'phonenumber', 'tel', 'telephone', 'mobile', 'contactno', 'contactnumber'].includes(h)) return 'phone';
    if (['linkedin', 'linkedinprofile', 'linkedinurl', 'linkedinlink', 'profileurl'].includes(h)) return 'linkedin';
    if (['active', 'status', 'isactive', 'enabled'].includes(h)) return 'active';
    return null;
  };

  const parseFile = (file: File) => {
    setIsParsing(true);
    setParseError(null);
    setFailedRows([]);
    setSelectedErrorRow(null);
    setSelectedFile(file);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        // Parse workbook
        const workbook = XLSX.read(data, { type: 'binary' });
        const firstSheetName = workbook.SheetNames[0];
        if (!firstSheetName) {
          throw new Error('This Excel or CSV file does not contain any sheets.');
        }

        const worksheet = workbook.Sheets[firstSheetName];
        // Read sheet as double array to retrieve and match headers
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        if (jsonData.length === 0) {
          throw new Error('The selected sheet is empty.');
        }

        const fileHeaders = ((jsonData[0] as string[]) || []).map(h => h === undefined || h === null ? '' : String(h).trim()).filter(h => h);
        if (fileHeaders.length === 0) {
          throw new Error('No valid headers found in the first row.');
        }
        const dataRows = jsonData.slice(1) as any[][];

        setRawFileHeaders(fileHeaders);
        setRawDataRows(dataRows);

        // Headers mapping initialization
        const initialMappings: Record<string, string> = {};
        
        fileHeaders.forEach((header) => {
          const matchedField = mapHeaderToField(header);
          if (matchedField && !initialMappings[matchedField]) {
             initialMappings[matchedField] = header;
          }
        });

        setUserMappings(initialMappings);
        setUploadedFileName(file.name);
        setImportStep('mapping');

      } catch (err: any) {
        console.error(err);
        setParseError(err.message || 'Failed to read spreadsheet file.');
        setSelectedFile(null);
      } finally {
        setIsParsing(false);
      }
    };

    reader.onerror = () => {
      setParseError('FileReader encountered error while processing.');
      setIsParsing(false);
      setSelectedFile(null);
    };

    reader.readAsBinaryString(file);
  };

  const processMappedData = () => {
    try {
        setParseError(null);
        // Build mapped indices from user choices
        const mappedIndices: Record<string, number> = {};
        const matchedLabels: Record<string, string> = {};

        // Find indices in rawFileHeaders
        (Object.entries(userMappings) as [string, string][]).forEach(([field, header]) => {
          if (!header) return;
          const idx = rawFileHeaders.findIndex(h => h === header);
          if (idx !== -1) {
            mappedIndices[field] = idx;
            matchedLabels[field] = header;
          }
        });

        // Validation target: Required fields must be mapped
        const missingFields: string[] = [];
        if (mappedIndices['name'] === undefined) missingFields.push('Name');
        if (mappedIndices['fullName'] === undefined) missingFields.push('Full Name');
        if (mappedIndices['company'] === undefined) missingFields.push('Company');
        if (mappedIndices['email'] === undefined) missingFields.push('Email');

        if (missingFields.length > 0) {
          throw new Error(`Could not map required headers: ${missingFields.join(', ')}. Please assign them.`);
        }

        // Map rows
        const contactsToImport: any[] = [];
        const foundFailedRows: FailedRow[] = [];
        let skippedCount = 0;

        rawDataRows.forEach((row, rowIdx) => {
          const isEmpty = row.every(val => val === undefined || val === null || String(val).trim() === '');
          if (isEmpty) return;

          const getVal = (field: string) => {
            const idx = mappedIndices[field];
            if (idx === undefined) return '';
            const rawVal = row[idx];
            return rawVal !== undefined && rawVal !== null ? String(rawVal).trim() : '';
          };

          const name = getVal('name');
          const fullName = getVal('fullName');
          const company = getVal('company');
          const email = getVal('email');
          const phone = getVal('phone');
          const linkedin = getVal('linkedin');

          // Active status mapping (defaults to true)
          let active = true;
          const rawActive = getVal('active').toLowerCase();
          if (rawActive === 'false' || rawActive === '0' || rawActive === 'no' || rawActive === 'inactive') {
            active = false;
          }

          // Build raw values mapping for detail inspection pop up
          const rawValuesMap: Record<string, string> = {};
          rawFileHeaders.forEach((h, idx) => {
            const keyStr = h;
            if (keyStr) {
              const cellVal = row[idx];
              rawValuesMap[keyStr] = cellVal !== undefined && cellVal !== null ? String(cellVal).trim() : '';
            }
          });

          const rowNumber = rowIdx + 2; // Assuming line 1 is headers

          // Validation check
          const missingRowFields: string[] = [];
          if (!name) missingRowFields.push('Name (Short)');
          if (!fullName) missingRowFields.push('Full Name');
          if (!company) missingRowFields.push('Company');
          if (!email) missingRowFields.push('Email');

          if (missingRowFields.length > 0) {
            skippedCount++;
            foundFailedRows.push({
              rowNumber,
              name: name || '[Incomplete]',
              email: email || '[Incomplete]',
              reason: `Missing required file columns: ${missingRowFields.join(', ')}`,
              rawData: rawValuesMap
            });
            return; // Skip invalid row
          }

          // Simple email regex test
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(email)) {
            skippedCount++;
            foundFailedRows.push({
              rowNumber,
              name,
              email,
              reason: `Incorrect e-mail address format: "${email}"`,
              rawData: rawValuesMap
            });
            return; // Skip incorrect emails
          }

          contactsToImport.push({
            name,
            fullName,
            company,
            email,
            phone: phone || undefined,
            linkedin: linkedin || undefined,
            active
          });
        });

        if (contactsToImport.length === 0 && foundFailedRows.length === 0) {
          throw new Error('No valid or invalid contact entries found in the file based on the mapping.');
        }

        setParsedContacts(contactsToImport);
        setSkippedRowCount(skippedCount);
        setFailedRows(foundFailedRows);
        setHeadersMatched(matchedLabels);
        setImportStep('preview');
    } catch (err: any) {
        setParseError(err.message || 'Mapping processing error.');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext === 'xlsx' || ext === 'csv') {
        parseFile(file);
      } else {
        setParseError('Invalid file type. Please upload only .xlsx or .csv spreadsheets.');
      }
    }
  };

  const handleFileBrowseChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      parseFile(file);
    }
  };

  // Trigger file deletion / reset the uploader back to clean state
  const handleDeleteUploadedFile = () => {
    setImportStep('upload');
    setRawFileHeaders([]);
    setRawDataRows([]);
    setUserMappings({});
    setSelectedFile(null);
    setParsedContacts([]);
    setFailedRows([]);
    setSelectedErrorRow(null);
    setSkippedRowCount(0);
    setUploadedFileName('');
    setHeadersMatched({});
    setParseError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleConfirmImport = async () => {
    if (parsedContacts.length === 0) return;
    setIsImporting(true);
    try {
      await onImport(parsedContacts);
      handleDeleteUploadedFile();
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsImporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        />

        {/* Modal body */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
          className="relative bg-white dark:bg-transparent dark:premium-glass-card backdrop-blur-xl rounded-[28px] shadow-2xl border border-slate-100 dark:border-white/5 w-full max-w-2xl overflow-hidden z-10 text-slate-900 dark:text-slate-100"
        >
          {/* Header */}
          <div className="flex items-center justify-between border border-slate-200/60 dark:border-[rgba(255,255,255,0.06)] bg-slate-50 dark:bg-[#0A1224] p-5 mx-6 mt-6 rounded-2xl mb-6 shadow-sm">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-[#2563eb] dark:text-blue-400 shadow-sm">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-sans tracking-tight">Import Directory Contacts</h2>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-mono uppercase tracking-wider mt-1">Add bulk cards using spreadsheets</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer p-1.5 rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-white/10 dark:bg-[#0D1730] bg-white shadow-sm hover:scale-105 active:scale-95"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="px-6 pb-6 overflow-y-auto max-h-[70vh] space-y-6">
            {importStep === 'upload' && (
              <>
            {/* Drag-and-drop file uploader area */}
                {!selectedFile ? (
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                      isDragOver
                        ? 'border-[#2563eb] bg-blue-50/50 dark:bg-blue-950/20'
                        : 'border-slate-200 dark:border-slate-700 hover:border-blue-400 hover:bg-slate-50/40 dark:hover:bg-slate-800/30'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.csv"
                      onChange={handleFileBrowseChange}
                      className="hidden"
                    />
                    
                    {isParsing ? (
                      <div className="flex flex-col items-center space-y-3 py-4">
                        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
                        <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">Reading and processing file...</span>
                      </div>
                    ) : (
                      <>
                        <div className="w-12 h-12 rounded-full bg-slate-50 dark:bg-white/5 flex items-center justify-center text-slate-500 dark:text-slate-400 mb-4 shadow-xs">
                          <Upload className="w-6 h-6" />
                        </div>
                        <p className="text-sm font-semibold mb-1">
                          Drag and drop your spreadsheet here, or <span className="text-blue-600 dark:text-blue-400">browse</span>
                        </p>
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                          Supports .xlsx or .csv files only (Max file size 5MB)
                        </p>
                      </>
                    )}
                  </div>
                ) : null}

                {/* Parser Errors Alert Banner */}
                {parseError && (
                  <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-800/40 rounded-2xl p-4 flex gap-3 text-red-700 dark:text-red-400 text-sm">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <div>
                      <h4 className="font-semibold">Parsing error occurred</h4>
                      <p className="text-xs mt-0.5">{parseError}</p>
                    </div>
                  </div>
                )}

                {/* Sample style structure header table */}
                <div className="space-y-2.5 mt-8">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-300">
                    <Info className="w-4 h-4 text-blue-500" />
                    <span>How to format your spreadsheet headings</span>
                  </div>
                  
                  <div className="border border-slate-200/60 dark:border-[rgba(255,255,255,0.06)] bg-white dark:bg-[#050A15] rounded-xl overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 dark:bg-[#0A1224] border-b border-slate-200/60 dark:border-[rgba(255,255,255,0.06)] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                            <th className="py-2.5 px-3">Name *</th>
                            <th className="py-2.5 px-3">Full Name *</th>
                            <th className="py-2.5 px-3">Company *</th>
                            <th className="py-2.5 px-3">Email *</th>
                            <th className="py-2.5 px-3">Phone</th>
                            <th className="py-2.5 px-3">LinkedIn</th>
                            <th className="py-2.5 px-3">Active</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-[rgba(255,255,255,0.06)] text-slate-600 dark:text-slate-300">
                          <tr className="hover:bg-slate-50/50 dark:hover:bg-white/5 transition-colors">
                            <td className="py-2.5 px-3 font-semibold text-[#2563eb] dark:text-blue-400">John</td>
                            <td className="py-2.5 px-3 font-medium">John Doe</td>
                            <td className="py-2.5 px-3 font-medium">Google</td>
                            <td className="py-2.5 px-3 font-medium">john.doe@google.com</td>
                            <td className="py-2.5 px-3 text-slate-400 dark:text-slate-500 font-mono">9876543210</td>
                            <td className="py-2.5 px-3 text-slate-400 dark:text-slate-500 truncate max-w-[120px]">https://linkedin.com/...</td>
                            <td className="py-2.5 px-3 text-emerald-600 font-medium">TRUE</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 leading-normal">
                    * Column headers can be flexible and case-insensitive (e.g. "Work Email" or "E-mail" matches email header). Starred fields (*) are strictly required per row. Values for "Active" can be TRUE/FALSE or YES/NO.
                  </p>
                </div>
              </>
            )}

            {importStep === 'mapping' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-800/40 rounded-2xl p-4 flex gap-3 text-blue-700 dark:text-blue-400 text-sm">
                  <Info className="w-5 h-5 shrink-0" />
                  <div>
                    <h4 className="font-semibold">Map Columns</h4>
                    <p className="text-xs mt-0.5">Please map the columns from your spreadsheet to the corresponding internal fields.</p>
                  </div>
                </div>

                <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {INTERNAL_FIELDS.map(field => (
                    <div key={field.id} className="p-4 flex items-center justify-between bg-white dark:bg-slate-900">
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          {field.label}
                          {field.required && <span className="text-rose-500">*</span>}
                        </span>
                        <span className="text-xs text-slate-500">Internal field</span>
                      </div>
                      
                      <div className="w-1/2">
                        <select
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                          value={userMappings[field.id] || ''}
                          onChange={(e) => {
                            setUserMappings(prev => ({ ...prev, [field.id]: e.target.value }));
                            setParseError(null);
                          }}
                        >
                          <option value="">-- Ignore unmapped --</option>
                          {rawFileHeaders.map(h => (
                            <option key={h} value={h}>{h}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>

                {parseError && (
                  <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-800/40 rounded-2xl p-4 flex gap-3 text-red-700 dark:text-red-400 text-sm">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <div>
                      <h4 className="font-semibold">Mapping Error</h4>
                      <p className="text-xs mt-0.5">{parseError}</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {importStep === 'preview' && (
              <>
                  {/* File Loaded/Parsed Status Widget */}
                  <div className="bg-slate-50 dark:bg-[#0A1224] rounded-2xl border border-slate-200/60 dark:border-[rgba(255,255,255,0.06)] p-5 space-y-4 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                          <FileSpreadsheet className="w-5.5 h-5.5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold truncate max-w-xs">{uploadedFileName}</p>
                          <p className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-0.5">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            File verified and parsed
                          </p>
                        </div>
                      </div>
                      
                      <button
                        onClick={handleDeleteUploadedFile}
                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all cursor-pointer"
                        title="Delete and upload different file"
                      >
                        <Trash2 className="w-4.5 h-4.5" />
                      </button>
                    </div>

                    {/* Meta stats */}
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-3 rounded-xl">
                        <span className="text-slate-400 block mb-0.5">Successful Cards</span>
                        <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{parsedContacts.length}</span>
                      </div>
                      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-3 rounded-xl">
                        <span className="text-slate-400 block mb-0.5">Skipped (Incomplete Rows)</span>
                        <span className="text-lg font-bold text-amber-500">{skippedRowCount}</span>
                      </div>
                    </div>

                    {/* matched columns overview */}
                    <div className="text-xs space-y-2">
                      <p className="font-semibold text-slate-500 dark:text-slate-400">Mapped Headers Analysis:</p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {Object.entries(headersMatched).map(([field, label]) => (
                          <div key={field} className="bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 rounded-lg flex items-center justify-between text-[11px]">
                            <span className="font-mono text-slate-400 block uppercase tracking-wide text-[9px] font-bold">{field}</span>
                            <span className="font-medium text-slate-700 dark:text-slate-200 truncate ml-1">"{label}"</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
              </>
            )}
          </div>
          {/* Action buttons footer */}
          {importStep !== 'upload' && (
            <div className="px-6 py-4 border-t border-slate-200/60 dark:border-[rgba(255,255,255,0.06)] flex items-center justify-end gap-3">
              {importStep === 'mapping' && (
                <button
                  onClick={processMappedData}
                  className="px-6 py-2.5 rounded-xl bg-[#2563eb] hover:bg-[#1e3a5f] text-white text-sm font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer border border-transparent shadow-sm"
                >
                  Confirm Mapping
                </button>
              )}

              {importStep === 'preview' && (
                <button
                  onClick={handleConfirmImport}
                  disabled={parsedContacts.length === 0 || isImporting}
                  className="px-6 py-2.5 rounded-xl bg-[#2563eb] hover:bg-[#1e3a5f] disabled:opacity-50 text-white text-sm font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer border border-transparent"
                >
                  {isImporting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Importing...</span>
                    </>
                  ) : (
                    <span>Import {parsedContacts.length > 0 ? `${parsedContacts.length} ` : ''}Contacts</span>
                  )}
                </button>
              )}
            </div>
          )}

          {/* Interactive Pop-up / Overlay for Inspecting Specific Failed Row */}
          <AnimatePresence>
            {selectedErrorRow && (
              <div className="absolute inset-0 z-50 flex items-center justify-center p-4">
                {/* Backdrop exclusive for nested inspector pop-up */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setSelectedErrorRow(null)}
                  className="absolute inset-0 bg-slate-900/70 backdrop-blur-xs cursor-pointer"
                />

                {/* Inspector card body */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.92, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.92, y: 12 }}
                  transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                  className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/60 dark:border-[rgba(255,255,255,0.06)] w-full max-w-md overflow-hidden z-20 text-slate-900 dark:text-slate-100 animate-slide-in"
                >
                  <div className="px-5 py-4 border-b border-slate-200/60 dark:border-[rgba(255,255,255,0.06)] flex items-center justify-between bg-slate-50 dark:bg-[#0A1224]">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-500/10 flex items-center justify-center text-rose-500">
                        <AlertCircle className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <h4 className="text-xs uppercase font-mono font-extrabold tracking-wider text-rose-600">
                          Row {selectedErrorRow.rowNumber} Report Inspect
                        </h4>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500">
                          Excel row verification breakdown
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setSelectedErrorRow(null)}
                      className="p-1 rounded-lg text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-5 space-y-4 max-h-[320px] overflow-y-auto">
                    {/* Error Banner inside the inspector popup */}
                    <div className="p-3.5 bg-rose-500/10 border border-rose-200 dark:border-rose-900/50 rounded-xl text-rose-600 dark:text-rose-400 space-y-1">
                      <span className="text-[9px] font-mono uppercase tracking-widest font-extrabold text-rose-500 block">
                        Reason for skipped entry
                      </span>
                      <p className="text-xs font-semibold leading-relaxed">
                        {selectedErrorRow.reason}
                      </p>
                    </div>

                    {/* Raw Cell values parsed */}
                    <div className="space-y-2">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                        Cell Values Extracted:
                      </p>
                      <div className="border border-slate-100 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                        {Object.entries(selectedErrorRow.rawData).map(([headerKey, cellVal]) => {
                          const strVal = String(cellVal || '');
                          const isWarningHeader = 
                            (headerKey.toLowerCase().includes('name') && !strVal) || 
                            (headerKey.toLowerCase().includes('email') && (!strVal || !strVal.includes('@'))) ||
                            (headerKey.toLowerCase().includes('company') && !strVal);

                          return (
                            <div 
                              key={headerKey}
                              className={`px-3.5 py-2.5 flex items-center justify-between font-medium ${
                                isWarningHeader ? 'bg-rose-500/5 dark:bg-rose-500/10' : ''
                              }`}
                            >
                              <div className="flex items-center gap-1.5">
                                <ChevronRight className="w-3 h-3 text-slate-300" />
                                <span className="font-mono text-[10px] uppercase font-bold text-slate-400">
                                  {headerKey}
                                </span>
                              </div>
                              <span className={`font-semibold max-w-[200px] truncate ${
                                strVal 
                                  ? 'text-slate-800 dark:text-slate-200' 
                                  : 'text-rose-500/60 font-medium italic text-[11px]'
                              }`}>
                                {strVal || '[Blank field value]'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 bg-slate-50 dark:bg-[#0A1224] border-t border-slate-200/60 dark:border-[rgba(255,255,255,0.06)] flex justify-end">
                    <button
                      type="button"
                      onClick={() => setSelectedErrorRow(null)}
                      className="px-4 py-1.5 rounded-lg bg-[#2563eb] hover:bg-[#1e3a5f] text-white font-semibold text-xs transition-colors cursor-pointer shadow-sm"
                    >
                      Close Report
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
