import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

const AppContext = createContext(null);

export const PET_NAME_MAX_LENGTH = 24;

/**
 * Lightweight app context for UI-owned state: the cat's name and the
 * notification currently shown in the modal. The coin economy itself lives
 * in Redux, as required by the user story.
 */
export const AppProvider = ({ children }) => {
  const [petName, setPetName] = useState("");
  const [notification, setNotification] = useState(null);

  const namePet = useCallback((rawName) => {
    const cleanName = rawName
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, PET_NAME_MAX_LENGTH);
    if (!cleanName) return false;

    setPetName(cleanName);
    return true;
  }, []);

  const notify = useCallback((notice) => {
    setNotification(notice);
  }, []);

  const dismissNotification = useCallback(() => {
    setNotification(null);
  }, []);

  const value = useMemo(
    () => ({
      petName,
      namePet,
      notification,
      notify,
      dismissNotification,
    }),
    [petName, namePet, notification, notify, dismissNotification],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error("useApp must be used inside an AppProvider");
  }

  return context;
};
