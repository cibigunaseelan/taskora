import {
  type IconWeight,
  Archive,
  Bell,
  Bug,
  Buildings,
  CalendarBlank,
  ChartLineUp,
  CheckCircle,
  Clock,
  Files,
  FolderOpen,
  Gauge,
  GearSix,
  House,
  ListChecks,
  Pulse,
  Scales,
  SquaresFour,
  Star,
  Tray,
  UserCircle,
  UsersThree,
} from "phosphor-react-native";
import type { ComponentType } from "react";

const ICONS: Record<string, ComponentType<{ color: string; size: number; weight?: IconWeight }>> = {
  Archive,
  Bell,
  Bug,
  Buildings,
  CalendarBlank,
  ChartLineUp,
  CheckCircle,
  Clock,
  Files,
  FolderOpen,
  Gauge,
  GearSix,
  House,
  ListChecks,
  Pulse,
  Scales,
  SquaresFour,
  Star,
  Tray,
  UserCircle,
  UsersThree,
};

export interface NavIconProps {
  readonly color: string;
  readonly name: string;
  readonly size: number;
  readonly weight?: IconWeight;
}

/** A navigation icon by the name the navigation data uses. */
export const NavIcon = ({ color, name, size, weight = "regular" }: NavIconProps) => {
  const Icon = ICONS[name];
  return Icon === undefined ? null : <Icon color={color} size={size} weight={weight} />;
};
