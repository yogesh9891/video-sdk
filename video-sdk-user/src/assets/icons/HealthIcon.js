import * as React from "react";
import Svg, { Path, Defs, LinearGradient, Stop } from "react-native-svg";

const HealthIcon = (props) => (
  <Svg width={24} height={26} viewBox="0 0 24 26" fill="none" {...props}>
    <Path
      d="M21.876 3.22829C20.4824 1.69001 18.624 0.84375 16.6424 0.84375C14.9296 0.84375 13.308 1.47683 12 2.64204C10.692 1.47683 9.0704 0.84375 7.3576 0.84375C5.376 0.84375 3.5176 1.69001 2.124 3.22829C-0.708 6.35329 -0.708 11.4373 2.124 14.5623L11.4088 24.807C11.5608 24.9733 11.7752 25.0686 12 25.0686C12.2248 25.0686 12.4392 24.9733 12.5912 24.8062L21.876 14.5615C24.708 11.4373 24.708 6.35329 21.876 3.22829Z"
      fill="url(#paint0_linear_20117_286)"
    />
    <Defs>
      <LinearGradient
        id="paint0_linear_20117_286"
        x1={9}
        y1={0.789062}
        x2={9}
        y2={22.9952}
        gradientUnits="userSpaceOnUse"
      >
        <Stop stopColor="#F44650" />
        <Stop offset={1} stopColor="#CD323B" />
      </LinearGradient>
    </Defs>
  </Svg>
);

export default HealthIcon;