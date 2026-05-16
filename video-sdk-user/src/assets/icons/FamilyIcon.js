import * as React from "react";
import Svg, { Path, Defs, LinearGradient, Stop } from "react-native-svg";

const FamilyIcon = (props) => (
  <Svg width={21} height={22} viewBox="0 0 21 22" fill="none" {...props}>
    <Path
      d="M12.4698 10.6599C12.4696 11.1871 12.262 11.6926 11.8926 12.0653C11.5231 12.4379 11.0222 12.6472 10.4999 12.647C9.97759 12.6468 9.47676 12.4372 9.10758 12.0644C8.73839 11.6915 8.53108 11.1858 8.53125 10.6586C8.53142 10.1314 8.73907 9.62592 9.1085 9.25327C9.47794 8.88062 9.9789 8.67137 10.5012 8.67154C11.0235 8.67172 11.5243 8.88131 11.8935 9.2542C12.2627 9.6271 12.47 10.1328 12.4698 10.6599Z"
      fill="url(#paint0_linear_20117_296)"
    />
    <Path
      d="M18.7301 6.02344H15.3965C14.7943 6.02344 14.2168 6.26489 13.791 6.69468C13.3652 7.12447 13.126 7.70738 13.126 8.31519V12.647C13.126 12.9983 13.2643 13.3353 13.5104 13.5837C13.7565 13.8322 14.0904 13.9717 14.4384 13.9717V21.92H19.6881V13.9717C20.0362 13.9717 20.37 13.8322 20.6161 13.5837C20.8623 13.3353 21.0005 12.9983 21.0005 12.647V8.31519C21.0005 7.70738 20.7613 7.12447 20.3355 6.69468C19.9097 6.26489 19.3322 6.02344 18.7301 6.02344Z"
      fill="url(#paint1_linear_20117_296)"
    />
    <Defs>
      <LinearGradient
        id="paint0_linear_20117_296"
        x1={14.7659}
        y1={6.02344}
        x2={14.7659}
        y2={21.92}
        gradientUnits="userSpaceOnUse"
      >
        <Stop stopColor="#F74852" />
        <Stop offset={1} stopColor="#C92F38" />
      </LinearGradient>
      <LinearGradient
        id="paint1_linear_20117_296"
        x1={9.84347}
        y1={0.789062}
        x2={9.84347}
        y2={21.9246}
        gradientUnits="userSpaceOnUse"
      >
        <Stop stopColor="#F74852" />
        <Stop offset={1} stopColor="#C92F38" />
      </LinearGradient>
    </Defs>
  </Svg>
);

export default FamilyIcon;