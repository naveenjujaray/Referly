export const db = {};
export const googleProvider = {};

export enum OperationType {
  GET = 'GET',
  WRITE = 'WRITE',
  DELETE = 'DELETE'
}

export const handleFirestoreError = (error: any, type: string, path: string) => {
  console.error("DB Error:", error, type, path);
};

export const collection = (dbInstance: any, path: string) => path;
export const query = (path: string, ...args: any[]) => path;
export const orderBy = (field: string, direction: string) => ({ field, direction });

// This mock will not do actual real-time, just one fetch on connect for simplistic compatibility.
// If needed, polling could be added, but manual refresh is fine.
export const onSnapshot = (
  path: string,
  onData: (snapshot: any) => void,
  onError: (error: any) => void
) => {
  const loadData = async () => {
    try {
      const token = localStorage.getItem('jwt');
      if (!token) return;
      const res = await fetch('/api/' + path, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        onData({
          forEach: (cb: any) => {
            data.forEach((item: any) => {
              if (item.votedUsers && typeof item.votedUsers === 'string') {
                  try {
                      item.votedUsers = JSON.parse(item.votedUsers);
                  } catch(e) {}
              }
              cb({ id: item.id, data: () => item });
            });
          }
        });
      }
    } catch (e) {
      onError(e);
    }
  };
  loadData();
  // We can just poll or do nothing for now, manual refresh is fine.
  return () => {};
};

export const addDoc = async (collPath: string, data: any) => {
  const token = localStorage.getItem('jwt');
  const res = await fetch('/api/' + collPath, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}` 
    },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error("Failed to add");
  const result = await res.json();
  return { id: result.id };
};

export const updateDoc = async (docRef: string, data: any) => {
  const token = localStorage.getItem('jwt');
  const [coll, id] = docRef.split('/');
  const res = await fetch('/api/' + coll + '/' + id, {
    method: 'PUT',
    headers: { 
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}` 
    },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error("Failed to update");
  return true;
};

export const deleteDoc = async (docRef: string) => {
  const token = localStorage.getItem('jwt');
  const [coll, id] = docRef.split('/');
  const res = await fetch('/api/' + coll + '/' + id, {
    method: 'DELETE',
    headers: { 
      Authorization: `Bearer ${token}` 
    }
  });
  if (!res.ok) throw new Error("Failed to delete");
  return true;
};

export const doc = (dbInstance: any, collPath: string, id: string) => {
  return `${collPath}/${id}`;
};

export const serverTimestamp = () => new Date();

export const writeBatch = (dbInstance: any) => {
  const operations: { type: 'delete' | 'update' | 'add', ref: string, data?: any }[] = [];
  return {
    delete: (ref: any) => {
      operations.push({ type: 'delete', ref });
    },
    update: (ref: any, data: any) => {
      operations.push({ type: 'update', ref, data });
    },
    add: (collPath: string, data: any) => {
      operations.push({ type: 'add', ref: collPath, data });
    },
    commit: async () => {
      // Execute sequentially as simplistic mock
      for (const op of operations) {
        if (op.type === 'delete') {
          await deleteDoc(op.ref);
        } else if (op.type === 'update') {
          await updateDoc(op.ref, op.data);
        } else if (op.type === 'add') {
          await addDoc(op.ref, op.data);
        }
      }
    }
  };
};

export const enableIndexedDbPersistence = async (dbInstance: any) => {
  return true;
};
