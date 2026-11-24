import {
  BookOpen,
  Briefcase,
  Camera,
  Code2,
  Coffee,
  FolderKanban,
  GraduationCap,
  HeartPulse,
  Leaf,
  Music,
  Palette,
  Plane,
  Sparkles,
  User,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

export const ICONS: Record<string, LucideIcon> = {
  BookOpen,
  Code2,
  User,
  HeartPulse,
  Briefcase,
  FolderKanban,
  Wallet,
  Sparkles,
  Palette,
  Leaf,
  Music,
  Plane,
  Coffee,
  Camera,
  GraduationCap,
}

export function categoryIcon(name: string): LucideIcon {
  return ICONS[name] ?? Sparkles
}
