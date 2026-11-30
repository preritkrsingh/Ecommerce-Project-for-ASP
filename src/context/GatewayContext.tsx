import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  getGatewayConfig,
  saveGatewayConfig,
  subscribeGatewayInspection,
  type GatewayConfig,
  type GatewayInspection,
} from '../lib/gateway.ts';

interface GatewayContextValue {
  config: GatewayConfig;
  updateConfig: (next: GatewayConfig) => void;
  lastInspection: GatewayInspection | null;
  clearInspection: () => void;
  isConfigOpen: boolean;
  setIsConfigOpen: (open: boolean) => void;
  isDemoPanelOpen: boolean;
  setIsDemoPanelOpen: (open: boolean) => void;
}

const GatewayContext = createContext<GatewayContextValue | null>(null);

export function GatewayProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<GatewayConfig>(() => getGatewayConfig());
  const [lastInspection, setLastInspection] = useState<GatewayInspection | null>(
    null,
  );
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [isDemoPanelOpen, setIsDemoPanelOpen] = useState(false);

  useEffect(() => {
    return subscribeGatewayInspection((inspection) => {
      setLastInspection(inspection);
    });
  }, []);

  const updateConfig = useCallback((next: GatewayConfig) => {
    const saved = saveGatewayConfig(next);
    setConfig(saved);
  }, []);

  const clearInspection = useCallback(() => {
    setLastInspection(null);
  }, []);

  return (
    <GatewayContext.Provider
      value={{
        config,
        updateConfig,
        lastInspection,
        clearInspection,
        isConfigOpen,
        setIsConfigOpen,
        isDemoPanelOpen,
        setIsDemoPanelOpen,
      }}
    >
      {children}
    </GatewayContext.Provider>
  );
}

export function useGateway(): GatewayContextValue {
  const ctx = useContext(GatewayContext);
  if (!ctx) {
    throw new Error('useGateway must be used inside GatewayProvider');
  }
  return ctx;
}
