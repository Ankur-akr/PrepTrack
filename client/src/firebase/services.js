import { reviewUpdate } from '../utils/revisions.js';
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  getDocs, 
  getDoc,
  setDoc,
  query, 
  serverTimestamp,
  deleteField,
  runTransaction,
  orderBy
} from "firebase/firestore";
import { db } from "./config";

// --- User Preferences Services ---

export const getUserPreferences = async (userId) => {
  try {
    const userRef = doc(db, "users", userId);
    const docSnap = await getDoc(userRef);
    if (docSnap.exists()) {
      return docSnap.data();
    }
    return null;
  } catch (error) {
    console.error("Error getting user preferences: ", error);
    throw error;
  }
};

export const updateUserPreferences = async (userId, preferences) => {
  try {
    const userRef = doc(db, "users", userId);
    // Use { merge: true } to create the document if it doesn't exist
    await setDoc(userRef, {
      ...preferences,
      updatedAt: serverTimestamp()
    }, { merge: true });
    return true;
  } catch (error) {
    console.error("Error updating user preferences: ", error);
    throw error;
  }
};

// --- Problem Services ---

export const addProblem = async (userId, problemData) => {
  try {
    const problemsRef = collection(db, "users", userId, "problems");
    
    // Check for duplicates
    const snapshot = await getDocs(problemsRef);
    const normalize = value => String(value || '').trim().toLowerCase();
    if (snapshot.docs.some(d => normalize(d.data().title) === normalize(problemData.title) && normalize(d.data().platform) === normalize(problemData.platform))) {
      throw new Error("This problem already exists in your tracker.");
    }

    const slug = (() => { try { const u = new URL(problemData.url); return u.hostname === 'leetcode.com' || u.hostname === 'www.leetcode.com' ? /^\/problems\/([a-z0-9-]+)/.exec(u.pathname)?.[1] : null; } catch { return null; } })();
    const key = slug && problemData.platform === 'LeetCode' ? 'leetcode_' + slug : 'manual_' + encodeURIComponent(problemData.platform.trim().toLowerCase() + '|' + problemData.title.trim().toLowerCase());
    const docRef = doc(problemsRef, key);
    await runTransaction(db, async transaction => {
      if ((await transaction.get(docRef)).exists()) throw new Error('This problem already exists in your tracker.');
      transaction.set(docRef, {
      ...problemData,
      ...(['Solved','Revision'].includes(problemData.status)?{solvedAt:serverTimestamp()}:{}),
      isFavourite: false,
      createdAt: serverTimestamp(),
      lastRevised: serverTimestamp(),
      revisionCount: 0
      });
    });
    return { ...problemData, id: docRef.id, isFavourite: false, revisionCount: 0, createdAt: new Date(), lastRevised: new Date() };
  } catch (error) {
    console.error("Error adding problem: ", error);
    throw error;
  }
};

export const getUserProblems = async (userId) => {
  try {
    const problemsRef = collection(db, "users", userId, "problems");
    const q = query(problemsRef, orderBy("createdAt", "desc"));
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id
    }));
  } catch (error) {
    console.error("Error getting problems: ", error);
    throw error;
  }
};

export const updateProblemStatus = async (userId, problemId, updates) => {
  try {
    const problemRef = doc(db, "users", userId, "problems", problemId);
    await runTransaction(db, async tx => {
      const snapshot = await tx.get(problemRef);
      if (!snapshot.exists()) throw new Error('Problem not found');
      const old = snapshot.data();
      const changes = { ...updates, updatedAt: serverTimestamp() };
      if (updates.status && updates.status !== old.status) {
        if (['Solved', 'Revision'].includes(updates.status) &&
            !['Solved', 'Revision'].includes(old.status) && !old.solvedAt) {
          changes.solvedAt = serverTimestamp();
        }
        if ('reviewDays' in old || 'confidence' in old) {
          changes.reviewDays = deleteField();
          changes.confidence = deleteField();
        }
      }
      tx.update(problemRef, changes);
    });
    return true;
  } catch (error) {
    console.error("Error updating problem: ", error);
    throw error;
  }
};

export const deleteProblem = async (userId, problemId) => {
  try {
    const problemRef = doc(db, "users", userId, "problems", problemId);
    await deleteDoc(problemRef);
    return true;
  } catch (error) {
    console.error("Error deleting problem: ", error);
    throw error;
  }
};

export const markRevision = async (userId, problem, rating) => {
  const ref = doc(db, 'users', userId, 'problems', problem.id);
  return runTransaction(db, async tx => {
    const snapshot = await tx.get(ref);
    if (!snapshot.exists()) throw new Error('Problem not found');
    const changes = reviewUpdate(snapshot.data(), problem.revisionCount ?? 0, rating, new Date());
    const update = { ...changes, lastRevised: serverTimestamp(), updatedAt: serverTimestamp() };
    if (rating === 'Done') {
      update.reviewDays = deleteField();
      update.confidence = deleteField();
    }
    tx.update(ref, update);
    return changes;
  });
};

// --- Notes Services ---

export const addNote = async (userId, noteData) => {
  try {
    const notesRef = collection(db, "users", userId, "notes");
    const docRef = await addDoc(notesRef, {
      ...noteData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return { id: docRef.id, ...noteData };
  } catch (error) {
    console.error("Error adding note: ", error);
    throw error;
  }
};

export const getUserNotes = async (userId) => {
  try {
    const notesRef = collection(db, "users", userId, "notes");
    const q = query(notesRef, orderBy("createdAt", "desc"));
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error("Error getting notes: ", error);
    throw error;
  }
};

export const updateNote = async (userId, noteId, updates) => {
  try {
    const noteRef = doc(db, "users", userId, "notes", noteId);
    await updateDoc(noteRef, {
      ...updates,
      updatedAt: serverTimestamp()
    });
    return true;
  } catch (error) {
    console.error("Error updating note: ", error);
    throw error;
  }
};

export const deleteNote = async (userId, noteId) => {
  try {
    const noteRef = doc(db, "users", userId, "notes", noteId);
    await deleteDoc(noteRef);
    return true;
  } catch (error) {
    console.error("Error deleting note: ", error);
    throw error;
  }
};
