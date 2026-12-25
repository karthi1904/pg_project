import React from 'react';
import {
  Cable,
  ShieldAlert,
  Lightbulb,
  Fan,
  Cpu,
  PlugZap,
  Zap,
  Wrench,
} from 'lucide-react';

const ICON_MAP = {
  cable: Cable,
  'shield-alert': ShieldAlert,
  lightbulb: Lightbulb,
  fan: Fan,
  cpu: Cpu,
  'plug-zap': PlugZap,
  zap: Zap,
  wrench: Wrench,
};

export function ServiceIcon({ name, className = 'w-5 h-5' }) {
  const IconComponent = ICON_MAP[name] || Zap;
  return <IconComponent className={className} />;
}
