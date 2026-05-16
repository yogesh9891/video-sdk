
import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { showLog } from '../utils/functions/commons';

const CircleWithColoredArcs = ({ radius,color }) => {
  const arcCount = 32;
  const angleIncrement = (2 * Math.PI - (2 * Math.PI / arcCount)) / arcCount;
  let colors=color||["yellow", "red", "red", "red", "yellow", "red", "red", "red", "red", "red", "red", "red", "red", "red", "red", "red"];
  let convertedArray = colors.slice(-12).concat(colors.slice(0, -12));
  showLog(convertedArray)
// print(converted_array)
  // const colors = 


  const arcs = Array.from({ length: arcCount }).map((_, index) => {
    const startAngle = index * (angleIncrement + 2 * Math.PI / arcCount);
    const endAngle = (index + 1) * angleIncrement + index * (2 * Math.PI / arcCount);

    // Calculate arc coordinates
    const startX = radius+4 + radius * Math.cos(startAngle);
    const startY = radius+4 + radius * Math.sin(startAngle);
    const endX = radius+4 + radius * Math.cos(endAngle);
    const endY = radius+4 + radius * Math.sin(endAngle);
    // showLog(index,startX,startY,endX,endY);
    // Create SVG path for the arc
    const pathData = `M ${startX} ${startY} A ${radius} ${radius} 0 0 1 ${endX} ${endY}`;

    return <Path key={index} d={pathData} fill="none" stroke={convertedArray[(index % colors.length)]} strokeWidth={8} strokeLinecap='round'  />;
  });

  return (
    <View style={{flex:1}}>
      <Svg  width={2 * radius + 8} height={2 * radius + 8}>
        {arcs}
      </Svg>
    </View>
  );
};

export default CircleWithColoredArcs;




// import React from 'react';
// import { View, StyleSheet } from 'react-native';
// import { Svg, Path } from 'react-native-svg';

// const CircleWithDots = ({ radius, arcCount }) => {
//     const angleIncrement = (2 * Math.PI) / arcCount;

//     const arcs = Array.from({ length: arcCount }).map((_, index) => {
//       const startAngle = index * angleIncrement;
//       const endAngle = (index + 1) * angleIncrement;
  
//       // Calculate arc coordinates
//       const startX = radius * Math.cos(startAngle);
//       const startY = radius * Math.sin(startAngle);
//       const endX = radius * Math.cos(endAngle);
//       const endY = radius * Math.sin(endAngle);
  
//       // Create SVG path for the arc
//       const pathData = `M ${startX} ${startY} A ${radius} ${radius} 0 0 1 ${endX} ${endY}`;
  
//       return <Path key={index} d={pathData} fill="none" stroke="blue" strokeWidth={2} />;
//     });
  
//     return (
//       <View>
//         <Svg width={2 * radius} height={2 * radius}>
//           {arcs}
//         </Svg>
//       </View>
//     );
// };

// const styles = StyleSheet.create({
//   container: {
//     backgroundColor:'red',
//     // alignItems: 'center',
//     // justifyContent: 'center',
//   },
// });

// export default CircleWithDots;

// import React from 'react';
// import { View, StyleSheet } from 'react-native';

// const CircleWithDots = ({ radius, dotCount }) => {
//   const center = { x: radius, y: radius };
//   const angleIncrement = (2 * Math.PI) / dotCount;

//   const dots = Array.from({ length: dotCount }).map((_, index) => {
//     const angle = index * angleIncrement;
//     const x = center.x + radius * Math.cos(angle);
//     const y = center.y + radius * Math.sin(angle);

//     return (
//       <View
//         key={index}
//         style={[styles.dot, { left: x, top: y }]}
//       />
//     );
//   });

//   return (
//     <View style={[styles.container, { width: 2 * radius, height: 2 * radius }]}>
//       {dots}
//     </View>
//   );
// };

// const styles = StyleSheet.create({
//   container: {
//     position: 'relative',
//   },
//   dot: {
//     width: 20, // Updated dot width
//     height: 20, // Updated dot height
//     borderRadius: 10, // Set to half of the dot width
//     backgroundColor: 'blue', // Customize dot color
//     position: 'absolute',
//   },
// });

// export default CircleWithDots;


