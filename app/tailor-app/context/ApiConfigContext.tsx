import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

const JAVA_URL_KEY = "@vanya/java_url";
const PYTHON_URL_KEY = "@vanya/python_url";

const DEFAULT_JAVA_URL = "https://tailor-api-98x4.onrender.com";
const DEFAULT_PYTHON_URL = "http://127.0.0.1:8000";

interface ApiConfigContextType {
  javaUrl: string;
  pythonUrl: string;
  setJavaUrl: (url: string) => Promise<void>;
  setPythonUrl: (url: string) => Promise<void>;
}

const ApiConfigContext = createContext<ApiConfigContextType>({
  javaUrl: DEFAULT_JAVA_URL,
  pythonUrl: DEFAULT_PYTHON_URL,
  setJavaUrl: async () => {},
  setPythonUrl: async () => {},
});

export function ApiConfigProvider({ children }: { children: React.ReactNode }) {
  const [javaUrl, setJavaUrlState] = useState(DEFAULT_JAVA_URL);
  const [pythonUrl, setPythonUrlState] = useState(DEFAULT_PYTHON_URL);

  useEffect(() => {
    AsyncStorage.multiGet([JAVA_URL_KEY, PYTHON_URL_KEY]).then((pairs) => {
      if (pairs[0][1]) setJavaUrlState(pairs[0][1]);
      if (pairs[1][1]) setPythonUrlState(pairs[1][1]);
    });
  }, []);

  const setJavaUrl = async (url: string) => {
    setJavaUrlState(url);
    await AsyncStorage.setItem(JAVA_URL_KEY, url);
  };

  const setPythonUrl = async (url: string) => {
    setPythonUrlState(url);
    await AsyncStorage.setItem(PYTHON_URL_KEY, url);
  };

  return (
    <ApiConfigContext.Provider
      value={{ javaUrl, pythonUrl, setJavaUrl, setPythonUrl }}
    >
      {children}
    </ApiConfigContext.Provider>
  );
}

export function useApiConfig() {
  return useContext(ApiConfigContext);
}
