import Svg, { Circle, G, Line, Path, Rect } from "react-native-svg";
import { Colors } from "@/constants/colors";

type AssetProps = {
  width?: number;
  height?: number;
};

/**
 * Editorial neo-brutalist food-rescue illustration for the welcome screen.
 */
export function WelcomeHeroAsset({ width = 188, height = 166 }: AssetProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 188 166" fill="none">
      {/* Hard offset shadow card */}
      <Rect
        x={18}
        y={18}
        width={154}
        height={136}
        rx={8}
        fill={Colors.primary}
      />
      {/* Main acid-lime canvas */}
      <Rect
        x={12}
        y={12}
        width={154}
        height={136}
        rx={8}
        fill={Colors.secondary}
        stroke={Colors.primary}
        strokeWidth={3}
      />
      {/* Decorative corner hatch lines */}
      <Line x1={24} y1={24} x2={38} y2={24} stroke={Colors.primary} strokeWidth={2.5} strokeLinecap="round" />
      <Line x1={24} y1={31} x2={32} y2={31} stroke={Colors.primary} strokeWidth={2.5} strokeLinecap="round" />

      {/* Baguette sticking out of food bag */}
      <G transform="rotate(-14 68 58)">
        <Rect
          x={52}
          y={28}
          width={24}
          height={54}
          rx={12}
          fill={Colors.softAmber}
          stroke={Colors.primary}
          strokeWidth={3}
        />
        <Line x1={58} y1={42} x2={68} y2={38} stroke={Colors.primary} strokeWidth={2.5} strokeLinecap="round" />
        <Line x1={58} y1={52} x2={68} y2={48} stroke={Colors.primary} strokeWidth={2.5} strokeLinecap="round" />
      </G>

      {/* Fresh leafy greens */}
      <Path
        d="M96 64 C96 42, 118 32, 124 46 C128 56, 118 68, 102 68 Z"
        fill={Colors.lightSage}
        stroke={Colors.primary}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Line x1={102} y1={64} x2={116} y2={47} stroke={Colors.primary} strokeWidth={2.5} strokeLinecap="round" />

      {/* Kraft paper rescue bag */}
      <Path
        d="M46 64 L126 64 L132 128 C132 131, 130 133, 127 133 L45 133 C42 133, 40 131, 40 128 Z"
        fill={Colors.surface}
        stroke={Colors.primary}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {/* Bag fold top */}
      <Path
        d="M46 64 L54 76 L118 76 L126 64"
        fill={Colors.softAmber}
        stroke={Colors.primary}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {/* Bag handle arc */}
      <Path
        d="M72 64 C72 52, 100 52, 100 64"
        stroke={Colors.primary}
        strokeWidth={3}
        strokeLinecap="round"
      />

      {/* Coral orange fruit beside bag */}
      <Circle
        cx={132}
        cy={116}
        r={18}
        fill={Colors.amber}
        stroke={Colors.primary}
        strokeWidth={3}
      />
      <Path
        d="M132 98 C134 91, 141 89, 145 93 C141 97, 136 99, 132 98 Z"
        fill={Colors.secondary}
        stroke={Colors.primary}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />

      {/* Bento / bowl emblem on bag */}
      <Rect
        x={64}
        y={89}
        width={44}
        height={28}
        rx={5}
        fill={Colors.secondary}
        stroke={Colors.primary}
        strokeWidth={2.5}
      />
      <Line x1={74} y1={98} x2={98} y2={98} stroke={Colors.primary} strokeWidth={2.5} strokeLinecap="round" />
      <Line x1={74} y1={106} x2={90} y2={106} stroke={Colors.primary} strokeWidth={2.5} strokeLinecap="round" />

      {/* Location pin stamp on top-right */}
      <G transform="translate(132, 18)">
        <Circle cx={16} cy={16} r={16} fill={Colors.amber} stroke={Colors.primary} strokeWidth={3} />
        <Circle cx={16} cy={14} r={5} fill={Colors.surface} stroke={Colors.primary} strokeWidth={2.5} />
      </G>
    </Svg>
  );
}

/**
 * Clean empty-basket illustration for empty states across home, explore, and activity.
 */
export function EmptyBasketAsset({ width = 124, height = 104 }: AssetProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 124 104" fill="none">
      {/* Subtle base shadow */}
      <Rect x={24} y={84} width={78} height={8} rx={4} fill={Colors.softAmber} />
      {/* Basket handle */}
      <Path
        d="M40 44 C40 20, 84 20, 84 44"
        stroke={Colors.primary}
        strokeWidth={3}
        strokeLinecap="round"
      />
      {/* Basket body */}
      <Path
        d="M22 44 L102 44 L92 84 C91 87, 89 88, 86 88 L38 88 C35 88, 33 87, 32 84 Z"
        fill={Colors.softAmber}
        stroke={Colors.primary}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {/* Basket rim */}
      <Rect
        x={18}
        y={38}
        width={88}
        height={11}
        rx={3}
        fill={Colors.surface}
        stroke={Colors.primary}
        strokeWidth={3}
      />
      {/* Woven lines */}
      <Line x1={46} y1={49} x2={49} y2={88} stroke={Colors.primary} strokeWidth={2.5} />
      <Line x1={62} y1={49} x2={62} y2={88} stroke={Colors.primary} strokeWidth={2.5} />
      <Line x1={78} y1={49} x2={75} y2={88} stroke={Colors.primary} strokeWidth={2.5} />
      <Line x1={29} y1={67} x2={95} y2={67} stroke={Colors.primary} strokeWidth={2.5} />
      {/* Small lime sprout */}
      <Path
        d="M96 34 C96 22, 108 18, 112 24 C115 29, 107 37, 96 34 Z"
        fill={Colors.secondary}
        stroke={Colors.primary}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * Compact meal-container illustration for food donation CTA and photo placeholder.
 */
export function ShareFoodAsset({ width = 72, height = 72 }: AssetProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 72 72" fill="none">
      {/* Offset shadow */}
      <Rect x={10} y={10} width={54} height={54} rx={8} fill={Colors.primary} />
      {/* Main container */}
      <Rect
        x={6}
        y={6}
        width={54}
        height={54}
        rx={8}
        fill={Colors.surface}
        stroke={Colors.primary}
        strokeWidth={2.5}
      />
      {/* Meal box */}
      <Rect
        x={16}
        y={28}
        width={34}
        height={20}
        rx={4}
        fill={Colors.softAmber}
        stroke={Colors.primary}
        strokeWidth={2.5}
      />
      {/* Box lid */}
      <Path
        d="M14 28 L52 28 L47 20 L19 20 Z"
        fill={Colors.amber}
        stroke={Colors.primary}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {/* Warm steam / freshness lines */}
      <Line x1={26} y1={13} x2={26} y2={16} stroke={Colors.primary} strokeWidth={2.5} strokeLinecap="round" />
      <Line x1={33} y1={11} x2={33} y2={16} stroke={Colors.primary} strokeWidth={2.5} strokeLinecap="round" />
      <Line x1={40} y1={13} x2={40} y2={16} stroke={Colors.primary} strokeWidth={2.5} strokeLinecap="round" />
    </Svg>
  );
}

/**
 * Neo-brutalist shield & checklist illustration for the Admin web portal.
 */
export function AdminShieldAsset({ width = 84, height = 84 }: AssetProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 84 84" fill="none">
      {/* Offset shadow */}
      <Path
        d="M44 10 L72 20 V42 C72 58 58 70 44 76 C30 70 16 58 16 42 V20 Z"
        fill={Colors.primary}
      />
      {/* Main shield */}
      <Path
        d="M40 6 L68 16 V38 C68 54 54 66 40 72 C26 66 12 54 12 38 V16 Z"
        fill={Colors.secondary}
        stroke={Colors.primary}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {/* Inner badge */}
      <Rect
        x={24}
        y={23}
        width={32}
        height={28}
        rx={5}
        fill={Colors.surface}
        stroke={Colors.primary}
        strokeWidth={2.5}
      />
      {/* Checkmark inside */}
      <Path
        d="M31 37 L37 43 L50 30"
        stroke={Colors.primary}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Coral accent dot */}
      <Circle
        cx={62}
        cy={16}
        r={7}
        fill={Colors.amber}
        stroke={Colors.primary}
        strokeWidth={2.5}
      />
    </Svg>
  );
}
