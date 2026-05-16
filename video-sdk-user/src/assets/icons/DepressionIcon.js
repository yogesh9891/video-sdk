import * as React from "react";
import Svg, { Path, Defs, LinearGradient, Stop } from "react-native-svg";

const DepressionIcon = (props) => (
  <Svg width={25} height={25} viewBox="0 0 25 25" fill="none" {...props}>
    <Path
      d="M5.455 5.234a4.122 4.122 0 0 1 7.059-2.897m0 20.51a4.122 4.122 0 0 1-6.025-3.45M7.415 18.7a3.09 3.09 0 0 1-4.182-4.311M3.81 14.664a4.635 4.635 0 0 1-2.447-2.59 4.635 4.635 0 0 1 5.841-6.581M16.05.869a4.122 4.122 0 0 0-3.538 1.469m0 20.51a4.122 4.122 0 0 0 6.025-3.45m-.875-.699a3.09 3.09 0 0 0 2.862.688 3.09 3.09 0 0 0 1.645-5.297M21.217 14.663a4.635 4.635 0 0 0 2.612-5.786M12.514 22.716V2.45m-3.538 7.321a3.09 3.09 0 0 0 3.54.208m3.534 5.149a3.09 3.09 0 0 1-3.541-.792M24.012 3.522h-2.653V.844h-2.653v2.678h-2.654v2.678h2.654v2.678h2.653V6.2h2.653V3.522Z"
      stroke="url(#paint0_linear_20117_266)"
      strokeWidth={1.5}
      strokeMiterlimit={10}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Defs>
      <LinearGradient
        id="paint0_linear_20117_266"
        x1={16.495}
        y1={0.844}
        x2={16.495}
        y2={22.716}
        gradientUnits="userSpaceOnUse"
      >
        <Stop stopColor="#F94953" />
        <Stop offset={1} stopColor="#C82F38" />
      </LinearGradient>
    </Defs>
  </Svg>
);

export default DepressionIcon;