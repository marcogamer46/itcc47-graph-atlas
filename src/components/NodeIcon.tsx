import {
  ArrowLeftRight,
  Box,
  Cpu,
  FileCode2,
  Gem,
  Layers,
  Lock,
  Map as MapIcon,
  Package,
  ShieldAlert,
  UserCheck,
  Workflow,
} from 'lucide-react';
import type { NodeIconName, ProjectNode } from '../data/projectGraph';

interface NodeIconProps {
  name: NodeIconName;
  accent: ProjectNode['accent'];
  size?: number;
  className?: string;
}

const ACCENT_COLOR_CLASS: Record<ProjectNode['accent'], string> = {
  green: 'text-[#79740e] dark:text-[#b8bb26]',
  yellow: 'text-[#b57614] dark:text-[#fabd2f]',
  orange: 'text-[#af3a03] dark:text-[#fe8019]',
  blue: 'text-[#076678] dark:text-[#83a598]',
  purple: 'text-[#8f3f71] dark:text-[#d3869b]',
  aqua: 'text-[#427b58] dark:text-[#8ec07c]',
  red: 'text-[#9d0006] dark:text-[#fb4934]',
};

const ACCENT_BG_CLASS: Record<ProjectNode['accent'], string> = {
  green: 'bg-[#79740e]/12 dark:bg-[#b8bb26]/15 border-[#79740e]/30 dark:border-[#b8bb26]/30',
  yellow: 'bg-[#b57614]/12 dark:bg-[#fabd2f]/15 border-[#b57614]/30 dark:border-[#fabd2f]/30',
  orange: 'bg-[#af3a03]/12 dark:bg-[#fe8019]/15 border-[#af3a03]/30 dark:border-[#fe8019]/30',
  blue: 'bg-[#076678]/12 dark:bg-[#83a598]/15 border-[#076678]/30 dark:border-[#83a598]/30',
  purple: 'bg-[#8f3f71]/12 dark:bg-[#d3869b]/15 border-[#8f3f71]/30 dark:border-[#d3869b]/30',
  aqua: 'bg-[#427b58]/12 dark:bg-[#8ec07c]/15 border-[#427b58]/30 dark:border-[#8ec07c]/30',
  red: 'bg-[#9d0006]/12 dark:bg-[#fb4934]/15 border-[#9d0006]/30 dark:border-[#fb4934]/30',
};

export function NodeIcon({ name, accent, size = 18, className = '' }: NodeIconProps) {
  const iconProps = { size, strokeWidth: 2, 'aria-hidden': true as const };

  const renderGlyph = () => {
    switch (name) {
      case 'map':
        return <MapIcon {...iconProps} />;
      case 'layers':
        return <Layers {...iconProps} />;
      case 'user-check':
        return <UserCheck {...iconProps} />;
      case 'gem':
        return <Gem {...iconProps} />;
      case 'shield-alert':
        return <ShieldAlert {...iconProps} />;
      case 'cpu':
        return <Cpu {...iconProps} />;
      case 'package':
        return <Package {...iconProps} />;
      case 'file-code':
        return <FileCode2 {...iconProps} />;
      case 'box':
        return <Box {...iconProps} />;
      case 'arrow-left-right':
        return <ArrowLeftRight {...iconProps} />;
      case 'lock':
        return <Lock {...iconProps} />;
      case 'workflow':
        return <Workflow {...iconProps} />;
    }
  };

  return (
    <span
      className={`inline-flex items-center justify-center rounded-md border shrink-0 ${ACCENT_BG_CLASS[accent]} ${ACCENT_COLOR_CLASS[accent]} ${className}`}
    >
      {renderGlyph()}
    </span>
  );
}
