import * as React from "react"
import { Dimensions } from 'react-native'
import Svg, { Defs, ClipPath, Rect, Path, G, Text, SvgXml, Circle, Pattern, Image, Use } from "react-native-svg"
/* SVGR has dropped some elements not supported by react-native-svg: title */

const { width } = Dimensions.get('screen');

export const TestGraph = (props) => {
    const data = [25, 42, 42, 42, 100, 23, 2];
    const data2 = [0, 10, 25, 100, 25, 10, 0];

    const width = 390; // SVG canvas width
    const height = 166; // SVG canvas height 

    const chartOne = generateSmoothPaths(data, width, height);
    const chartTwo = generateSmoothPaths(data2, width, height);

    return (
        <Svg
            xmlns="http://www.w3.org/2000/svg"
            width={380}
            height={250}
            aria-hidden="false"
            aria-label="Interactive chart"
            transform="translate(-20 0)"
            style={{
                fontFamily: "Roboto",
                fontSize: 12,
                overflow: 'hidden'
            }}
            {...props}
        >

            <G fill="none" stroke="#e6e6e6" aria-hidden="true" data-z-index={1}>
                <Path
                    d="M44 214.5h346M44 46.5h346M44 172.5h346M44 131.5h346M44 89.5h346"
                    data-z-index={1}
                />
            </G>

            <G aria-hidden="false" data-z-index={3}>
                <G
                    aria-hidden="true"
                    clipPath="url(#highcharts-pry03wm-1075-)"
                    data-z-index={0.1}
                    transform="translate(16 47)"
                >
                    <Path
                        d={chartOne.fillPath}
                        fill="#00246B"
                        data-z-index={0}
                    />
                    {/* Outline */}
                    <Path
                        d={chartOne.strokePath}
                        fill="none"
                        stroke="#00246B"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        data-z-index={1}
                    />
                </G>
                <G
                    aria-hidden="true"
                    clipPath="url(#highcharts-pry03wm-1075-)"
                    data-z-index={0.1}
                    transform="translate(16 47)"
                >
                    <Path
                        d={chartTwo.fillPath}
                        fill="rgba(202,220,252,0.35)"
                        data-z-index={0}
                    />
                    {/* Outline */}
                    <Path
                        d={chartTwo.strokePath}
                        fill="none"
                        stroke="#cadcfc"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        data-z-index={1}
                    />
                </G>
            </G>
            <Text
                x={210}
                y={24}
                aria-hidden="true"
                data-z-index={4}
                fontFamily="Roboto-Regular,Roboto"
                style={{
                    color: "#333",
                    fontSize: 12,
                    fill: "#333",
                    fontWeight: '700'
                }}
                textAnchor="middle"
            >Your Performance VS Average Owners</Text>
            <G
                aria-hidden="true"
                data-z-index={7}
                fontFamily="Roboto-Regular,Roboto"
                textAnchor="middle"
            >
                <Text
                    x={68.714}
                    y={233}
                    style={{
                        color: "#666",
                        cursor: "default",
                        fontSize: 11,
                        fill: "#666",
                        fontWeight: '600'
                    }}
                >
                    {"Mon"}
                </Text>
                <Text
                    x={118.143}
                    y={233}
                    style={{
                        color: "#666",
                        cursor: "default",
                        fontSize: 11,
                        fill: "#666",
                        fontWeight: '600'
                    }}
                >
                    {"Tue"}
                </Text>
                <Text
                    x={167.571}
                    y={233}
                    style={{
                        color: "#666",
                        cursor: "default",
                        fontSize: 11,
                        fill: "#666",
                        fontWeight: '600'
                    }}
                >
                    {"Wed"}
                </Text>
                <Text
                    x={217}
                    y={233}
                    style={{
                        color: "#666",
                        cursor: "default",
                        fontSize: 11,
                        fill: "#666",
                        fontWeight: '600'
                    }}
                >
                    {"Thu"}
                </Text>
                <Text
                    x={266.429}
                    y={233}
                    style={{
                        color: "#666",
                        cursor: "default",
                        fontSize: 11,
                        fill: "#666",
                        fontWeight: '600'
                    }}
                >
                    {"Fri"}
                </Text>
                <Text
                    x={315.857}
                    y={233}
                    style={{
                        color: "#666",
                        cursor: "default",
                        fontSize: 11,
                        fill: "#666",
                        fontWeight: '600'
                    }}
                >
                    {"Sat"}
                </Text>
                <Text
                    x={365.286}
                    y={233}
                    style={{
                        color: "#666",
                        cursor: "default",
                        fontSize: 11,
                        fill: "#666",
                        fontWeight: '600'
                    }}
                >
                    {"Sun"}
                </Text>
            </G>
        </Svg>
    )
}


/**
 * Function to generate smooth paths for a given data array
 * @param {Array<number>} data - Array of numerical values (length should be 7)
 * @param {number} width - Width of the SVG canvas
 * @param {number} height - Height of the SVG canvas
 * @returns {Object} - { fillPath: string, strokePath: string }
 */
const generateSmoothPaths = (data, width = 400, height = 250) => {
    if (data.length !== 7) {
        throw new Error("The data array must contain exactly 7 items.");
    }

    const xSpacing = width / (data.length + 1); // Spacing between points on x-axis

    // Map data to points on the SVG canvas, scaling y-values as a percentage of height
    const points = data.map((value, index) => ({
        x: (index + 1) * xSpacing,
        y: height - (height * value) / 100, // Scale y relative to 100
    }));

    // Generate the smooth path for the curve using cubic Bézier curves
    const generateSmoothPath = (pts) => {
        let d = `M${pts[0].x},${pts[0].y}`; // Start at the first point
        for (let i = 0; i < pts.length - 1; i++) {
            const cp1x = (pts[i].x + pts[i + 1].x) / 2; // Control point 1 (midpoint x)
            const cp1y = pts[i].y; // Control point 1 (current point y)
            const cp2x = (pts[i].x + pts[i + 1].x) / 2; // Control point 2 (midpoint x)
            const cp2y = pts[i + 1].y; // Control point 2 (next point y)
            d += ` C${cp1x},${cp1y} ${cp2x},${cp2y} ${pts[i + 1].x},${pts[i + 1].y}`;
        }
        return d;
    };

    // Generate the fill path (area under the curve)
    const fillPath = `${generateSmoothPath(points)} L${points[points.length - 1].x},${height} L${points[0].x},${height} Z`;

    // Generate the stroke path (outline)
    const strokePath = generateSmoothPath(points);

    return { fillPath, strokePath };
};

export const DashboardIcon = ({ width, ...props }) => {
    return <Svg
        xmlns="http://www.w3.org/2000/svg"
        width={width || 25}
        height={width || 25}
        fill="none"
        viewBox="0 0 64 64"
        {...props}
    >
        <Path
            fill="#B02020"
            d="M55.64 22.751H35.09a2 2 0 0 0-2 2v30.82a2.006 2.006 0 0 0 2 2h20.55a2.006 2.006 0 0 0 2-2v-30.82a2 2 0 0 0-2-2Z"
        />
        <Path
            fill="#E77878"
            d="M55.64 5.627H35.09a2 2 0 0 0-2 2v10.27a2.006 2.006 0 0 0 2 2h20.55a2.006 2.006 0 0 0 2-2V7.627a2 2 0 0 0-2-2ZM28.24 36.451H7.7a2 2 0 0 0-2 2v17.12a2 2 0 0 0 2 2h20.54a2 2 0 0 0 2-2v-17.12a2 2 0 0 0-2-2Z"
        />
        <Path
            fill="#B02020"
            d="M28.24 5.627H7.7a1.993 1.993 0 0 0-2 2v23.93a2 2 0 0 0 2 2h20.54a2 2 0 0 0 2-2V7.627a1.993 1.993 0 0 0-2-2Z"
        />
    </Svg>
}

export const EarnIcon = ({ w, ...props }) => {
    return <Svg
        xmlns="http://www.w3.org/2000/svg"
        width={w || 25}
        height={w || 25}
        fill="none"
        stroke="#fff"
        strokeWidth={3}
        viewBox="0 0 64 64"
        {...props}
    >
        <Path d="M32.94 57.93H10.41a3.07 3.07 0 0 1-3.07-3.06V9.13a3.07 3.07 0 0 1 3.07-3.06h21.21a3.07 3.07 0 0 1 3.07 3.06l-.12 9.34.08 16.26v4.42" />
        <Path
            strokeLinecap="round"
            d="M16.02 10.34h6.08M19.49 53.47h3.05M25.88 10.34h.13"
        />
        <Path d="M7.34 49.36h26.54M7.34 14.75h27.35M56.57 57.93H32.94l.81-14.74a10.64 10.64 0 0 1 10.62-10h1.25a10.13 10.13 0 0 1 10.11 9.56Z" />
        <Path d="m41.94 33.56-4.22-8a.27.27 0 0 1 .29-.4l2.55.42a25.2 25.2 0 0 0 8.13 0l2.81-.45a.27.27 0 0 1 .28.41l-4.63 7.77" />
        <Path strokeLinecap="round" d="m44.75 29.92-.56 3.23" />
        <Path d="M49.53 41.21a4.62 4.62 0 0 0-4.34-2.81c-3.91 0-4.06 2.81-4.06 2.81s-.59 3.45 4.2 3.82c5 .38 4.2 3.82 4.2 3.82a4.16 4.16 0 0 1-4.2 3.15c-3.69.19-4.84-3.69-4.84-3.69M45.19 35.92V54.9" />
    </Svg>
}

export const ManagementIcon = ({ w, ...props }) => {
    return <Svg
        xmlns="http://www.w3.org/2000/svg"
        width={w || 25}
        height={w || 25}
        viewBox="0 0 297 297"
        {...props}
    >
        <Path fill='#fff' d="m112.632 185.074 6.88-3.972a5.864 5.864 0 0 0 2.146-8.01l-13.036-22.579a5.861 5.861 0 0 0-8.009-2.146l-6.88 3.972a5.822 5.822 0 0 1-2.923.794c-3.063 0-5.872-2.449-5.872-5.872v-7.944a5.864 5.864 0 0 0-5.864-5.864H53.001a5.864 5.864 0 0 0-5.864 5.864v7.944c0 3.423-2.81 5.872-5.872 5.872a5.822 5.822 0 0 1-2.923-.794l-6.88-3.972a5.86 5.86 0 0 0-8.009 2.146l-13.036 22.579a5.864 5.864 0 0 0 2.146 8.01l6.88 3.972c3.909 2.257 3.909 7.899 0 10.156l-6.88 3.972a5.863 5.863 0 0 0-2.146 8.01l13.036 22.579a5.861 5.861 0 0 0 8.009 2.146l6.88-3.972a5.822 5.822 0 0 1 2.923-.794c3.063 0 5.872 2.449 5.872 5.872v7.944a5.864 5.864 0 0 0 5.864 5.864h26.072a5.864 5.864 0 0 0 5.864-5.864v-7.944c0-3.423 2.81-5.872 5.872-5.872.976 0 1.978.249 2.923.794l6.88 3.972a5.86 5.86 0 0 0 8.009-2.146l13.036-22.579a5.864 5.864 0 0 0-2.146-8.01l-6.88-3.972c-3.908-2.257-3.908-7.9.001-10.156zm-46.594 22.474c-9.608 0-17.396-7.789-17.396-17.396 0-9.608 7.789-17.396 17.396-17.396s17.396 7.789 17.396 17.396c0 9.607-7.789 17.396-17.396 17.396zM108.109 23.659A8.053 8.053 0 1 0 96.72 35.048l14.39 14.389c-52.889 2.619-95.701 44.162-100.334 96.506l1.19-2.062a19.183 19.183 0 0 1 16.57-9.564c.144 0 .287.013.431.017 9.074-37.721 41.965-66.251 81.815-68.729L96.72 79.666a8.053 8.053 0 0 0 11.388 11.389l28.004-28.004a8.055 8.055 0 0 0 0-11.388l-28.003-28.004zM209.868 64.857c17.881 0 32.428-14.547 32.428-32.428C242.296 14.547 227.749 0 209.868 0c-17.881 0-32.428 14.547-32.428 32.428 0 17.881 14.547 32.429 32.428 32.429zM273.039 152.276v-44.58c0-12.34-7.93-23.283-19.657-27.124l-.054-.018-17.152-2.84a2.875 2.875 0 0 0-3.545 1.764l-19.462 53.399c-1.123 3.081-5.48 3.081-6.602 0l-19.462-53.399a2.875 2.875 0 0 0-2.698-1.892c-.279 0-17.999 2.964-17.999 2.964-11.823 3.94-19.723 14.9-19.723 27.294v44.432c0 6.659 5.398 12.056 12.056 12.056h102.241c6.66 0 12.057-5.398 12.057-12.056zM287.37 162.933c-.673 9.215-8.233 14.858-17.45 15.526-7.062 40.425-41.207 71.64-82.979 74.237l14.061-14.061a8.053 8.053 0 1 0-11.389-11.389L161.61 255.25a8.053 8.053 0 0 0 0 11.389l28.003 28.003c1.573 1.572 3.633 2.358 5.694 2.358s4.122-.786 5.694-2.358a8.053 8.053 0 0 0 0-11.389l-14.389-14.389c56.028-2.774 100.758-49.227 100.758-105.931z" />
        <Path fill='#fff' d="M216.936 77.105c-.747-.814-1.84-1.224-2.946-1.224h-8.245c-1.105 0-2.198.41-2.946 1.224a3.825 3.825 0 0 0-.504 4.505l4.407 6.644-2.063 17.405 4.063 10.808c.396 1.087 1.933 1.087 2.33 0l4.063-10.808-2.063-17.405 4.407-6.644a3.823 3.823 0 0 0-.503-4.505z" />
    </Svg>
}

export const KnowledgeIcon = ({ w, ...props }) => {
    return <Svg
        xmlns="http://www.w3.org/2000/svg"
        width={w || 20}
        height={w || 20}
        viewBox="0 0 24 24"
        {...props}
    >
        <Path fill='#fff' d="M2 14V4h18v7.85l.565.34a2.47 2.47 0 0 1 .435-.135V1.875A.876.876 0 0 0 20.125 1H1.875A.876.876 0 0 0 1 1.875v12.25a.876.876 0 0 0 .875.875h8.176a2.477 2.477 0 0 1 .462-1zM2 2h18v1H2zm8 5h1v5H4V5h1v6h1V8h1v3h1V6h1v5h1zm3-1h1v1h-1zm6 0v1h-4V6zm-6 2h1v1h-1zm6 1h-4V8h4zm-6 1h1v1h-1zm6 1h-.061a2.484 2.484 0 0 0-.443-1H19zm2.5 2a1.486 1.486 0 0 0-.949.348l-2.581-1.549A1.5 1.5 0 1 0 15 11.5a1.483 1.483 0 0 0 .15.643l-2.008 2.007A1.483 1.483 0 0 0 12.5 14a1.497 1.497 0 0 0-.214 2.978l.448 2.24a1.495 1.495 0 1 0 2.088 1.976l4.208.601a1.499 1.499 0 1 0 2.164-1.617l.601-4.208A1.5 1.5 0 0 0 21.5 13zm-.5 9h-1v-1h1zm-8-1v-1h1v1zm-1-6h1v1h-1zm1.782 1.266 2.24.448a1.48 1.48 0 0 0 .138.446l-2.012 1.993a1.478 1.478 0 0 0-.434-.131l-.448-2.24a1.502 1.502 0 0 0 .516-.516zM17 11v1h-1v-1zm.266 1.782a1.494 1.494 0 0 0 .183-.13l2.581 1.55a1.503 1.503 0 0 0-.03.298 1.476 1.476 0 0 0 .018.182l-1.48.74a1.492 1.492 0 0 0-.824-.4zM17 17v-1h1v1zm-2.15 2.857 2.008-2.007a1.444 1.444 0 0 0 .962.114l1.532 2.582a1.496 1.496 0 0 0-.174.26l-4.208-.6a1.481 1.481 0 0 0-.12-.349zm5.351.173-1.549-2.581a1.347 1.347 0 0 0 .33-1.13l1.48-.74a1.502 1.502 0 0 0 .344.243l-.601 4.208zM21 15v-1h1v1zm-5.143-2.15a1.483 1.483 0 0 0 .429.128l.448 2.24a1.5 1.5 0 0 0-.516.516l-2.24-.448a1.481 1.481 0 0 0-.128-.428z" />
        <Path fill="none" d="M0 0h24v24H0z" />
    </Svg>
}

export const MenuIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 20}
        height={w || 20}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            d="M4 6h16M4 12h10M4 18h5"
            stroke={c || "#fff"}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
}

export const ToolsIcon = ({ w, c, ...props }) => {
    return <Svg
        xmlns="http://www.w3.org/2000/svg"
        width={w || 20}
        height={w || 20}
        viewBox="0 0 32 32"
        {...props}
    >
        <Defs>
            <ClipPath id="a">
                <Path d="M0 0h32v32H0z" />
            </ClipPath>
        </Defs>
        <G clipPath="url(#a)" data-name="Group 1718">
            <G data-name="Group 1717">
                <G data-name="Group 1716">
                    <Path
                        fill={c || "#fff"}
                        d="M27.9 3.449a3.524 3.524 0 0 0-2.594 5.925l-4.357 7.284a3.53 3.53 0 0 0-.877-.123 3.492 3.492 0 0 0-1.68.444l-3.372-3.372a3.488 3.488 0 0 0 .444-1.679 3.538 3.538 0 1 0-6.131 2.387l-4.358 7.284a3.477 3.477 0 0 0-.877-.123 3.568 3.568 0 1 0 2.594 1.15l4.357-7.284a3.53 3.53 0 0 0 .877.123 3.492 3.492 0 0 0 1.68-.444l3.372 3.372a3.488 3.488 0 0 0-.444 1.679 3.538 3.538 0 1 0 6.131-2.386l4.358-7.285a3.477 3.477 0 0 0 .877.123 3.537 3.537 0 1 0 0-7.075Zm-23.8 23.1a1.537 1.537 0 1 1 1.538-1.537A1.54 1.54 0 0 1 4.1 26.551Zm6.291-14.623a1.537 1.537 0 1 1 1.537 1.537 1.54 1.54 0 0 1-1.538-1.535Zm9.683 9.682a1.538 1.538 0 1 1 0-3.075 1.517 1.517 0 0 1 .777.219l.008.007.024.01a1.534 1.534 0 0 1-.809 2.839Zm7.828-13.086a1.517 1.517 0 0 1-.778-.219l-.007-.006-.014-.005a1.53 1.53 0 1 1 .8.23Z"
                        data-name="Path 3714"
                    />
                </G>
            </G>
        </G>
    </Svg>
}


export const ToolsIcon2 = ({ w, c, ...props }) => {
    return <Svg
        width={w || 20}
        height={w || 20}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            d="M6 6l4.5 4.5M6 6H3L2 3l1-1 3 1v3zm13.259-3.259l-2.628 2.628c-.396.396-.594.594-.668.822a1 1 0 000 .618c.074.228.272.426.668.822l.238.238c.396.396.594.594.822.668a1 1 0 00.618 0c.228-.074.426-.272.822-.668L21.59 5.41a5.5 5.5 0 01-6.16 7.485c-.485-.096-.729-.144-.876-.13a.836.836 0 00-.373.114c-.13.07-.261.201-.523.463L6.5 20.5a2.121 2.121 0 01-3-3l7.157-7.157c.262-.262.393-.393.463-.524a.836.836 0 00.113-.372c.015-.148-.033-.39-.129-.877a5.5 5.5 0 018.155-5.83zM12 15l5.5 5.5a2.121 2.121 0 003-3l-4.525-4.525a5.475 5.475 0 01-.934-.17c-.39-.107-.816-.03-1.101.255L12 15z"
            stroke={c || "#000"}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
}

export const NetworkIcon = ({ w, ...props }) => {
    return <Svg
        xmlns="http://www.w3.org/2000/svg"
        width={w || 25}
        height={w || 25}
        fill="none"
        viewBox="0 0 24 24"
        {...props}
    >
        <Path
            stroke="#fff"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 12h18m-9-4v4m-5.5 0v4m11-4v4m-7.4-8h3.8c.56 0 .84 0 1.054-.109a1 1 0 0 0 .437-.437c.109-.214.109-.494.109-1.054V4.6c0-.56 0-.84-.109-1.054a1 1 0 0 0-.437-.437C14.74 3 14.46 3 13.9 3h-3.8c-.56 0-.84 0-1.054.109a1 1 0 0 0-.437.437C8.5 3.76 8.5 4.04 8.5 4.6v1.8c0 .56 0 .84.109 1.054a1 1 0 0 0 .437.437C9.26 8 9.54 8 10.1 8Zm5.5 13h3.8c.56 0 .84 0 1.054-.109a1 1 0 0 0 .437-.437C21 20.24 21 19.96 21 19.4v-1.8c0-.56 0-.84-.109-1.054a1 1 0 0 0-.437-.437C20.24 16 19.96 16 19.4 16h-3.8c-.56 0-.84 0-1.054.109a1 1 0 0 0-.437.437C14 16.76 14 17.04 14 17.6v1.8c0 .56 0 .84.109 1.054a1 1 0 0 0 .437.437C14.76 21 15.04 21 15.6 21Zm-11 0h3.8c.56 0 .84 0 1.054-.109a1 1 0 0 0 .437-.437C10 20.24 10 19.96 10 19.4v-1.8c0-.56 0-.84-.109-1.054a1 1 0 0 0-.437-.437C9.24 16 8.96 16 8.4 16H4.6c-.56 0-.84 0-1.054.109a1 1 0 0 0-.437.437C3 16.76 3 17.04 3 17.6v1.8c0 .56 0 .84.109 1.054a1 1 0 0 0 .437.437C3.76 21 4.04 21 4.6 21Z"
        />
    </Svg>
}


export const FullStarIcon = ({ w, c, ...props }) => {
    return <Svg
        xmlns="http://www.w3.org/2000/svg"
        width={w || 24}
        height={w || 24}
        viewBox="0 0 64 64"
        xmlSpace="preserve"
        {...props}
    >
        <Path
            fill={c || "#231F20"}
            d="M62.799 23.737a3.941 3.941 0 00-3.139-2.642l-16.969-2.593-7.622-16.237a3.938 3.938 0 00-7.13 0l-7.623 16.238-16.969 2.593a3.937 3.937 0 00-2.222 6.642l12.392 12.707-2.935 17.977a3.94 3.94 0 005.797 4.082l15.126-8.365 15.126 8.365a3.94 3.94 0 005.796-4.082l-2.935-17.977 12.393-12.707a3.942 3.942 0 00.914-4.001z"
        />
    </Svg>
};

export const HalfStarIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 30}
        height={w || 30}
        viewBox="0 0 24 24"
        baseProfile="tiny"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path fill={c || 'yellow'} d="M3.1 11.3l3.6 3.3-1 4.6c-.1.6.1 1.2.6 1.5.2.2.5.3.8.3.2 0 .4 0 .6-.1 0 0 .1 0 .1-.1l4.1-2.3 4.1 2.3s.1 0 .1.1c.5.2 1.1.2 1.5-.1.5-.3.7-.9.6-1.5l-1-4.6c.4-.3 1-.9 1.6-1.5l1.9-1.7.1-.1c.4-.4.5-1 .3-1.5s-.6-.9-1.2-1h-.1l-4.7-.5-1.9-4.3s0-.1-.1-.1c-.1-.7-.6-1-1.1-1-.5 0-1 .3-1.3.8 0 0 0 .1-.1.1L8.7 8.2 4 8.7h-.1c-.5.1-1 .5-1.2 1-.1.6 0 1.2.4 1.6zm8.9 5V5.8l1.7 3.8c.1.3.5.5.8.6l4.2.5-3.1 2.8c-.3.2-.4.6-.3 1 0 .2.5 2.2.8 4.1l-3.6-2.1c-.2-.2-.3-.2-.5-.2z" />
    </Svg>
}


export const EmptyStarIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 30}
        height={w || 30}
        style={{ marginLeft: -3 }}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            d="M11.27 4.411c.23-.52.346-.779.508-.859a.5.5 0 01.444 0c.161.08.277.34.508.86l1.845 4.136c.068.154.102.23.155.29a.5.5 0 00.168.121c.072.032.156.041.323.059l4.505.475c.565.06.848.09.974.218a.5.5 0 01.137.423c-.026.178-.237.368-.66.75l-3.364 3.031c-.125.113-.188.17-.227.238a.5.5 0 00-.064.197c-.009.079.009.161.044.326l.94 4.43c.117.557.176.835.093.994a.5.5 0 01-.36.261c-.177.03-.423-.111-.916-.396l-3.924-2.263c-.145-.084-.218-.126-.295-.142a.502.502 0 00-.208 0c-.078.017-.15.058-.296.142l-3.923 2.263c-.493.285-.74.427-.917.396a.5.5 0 01-.36-.26c-.083-.16-.024-.438.094-.995l.94-4.43c.035-.165.052-.247.044-.326a.5.5 0 00-.064-.197c-.04-.069-.102-.125-.227-.238l-3.365-3.032c-.422-.38-.633-.57-.66-.749a.5.5 0 01.138-.423c.126-.128.409-.158.974-.218l4.504-.475c.168-.018.251-.027.323-.059a.5.5 0 00.168-.122c.053-.059.088-.135.156-.289l1.844-4.137z"
            stroke={c || 'yellow'}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
}

export const CompletionRate = ({ rate = 34 }) => {
    return (
        <Svg width="100%" height="16" style={{ position: 'relative', borderRadius: 10, overflow: 'hidden' }}>
            {/* Background Bar */}
            <Rect x="0" y="0" width="100%" height="16" fill="#FB9EC6" rx="4" ry="8" />

            {/* Progress Bar */}
            <Rect x="0" y="0" width={`${rate}%`} height="16" fill="blue" rx="4" ry="4" />

            {/* Text */}
            <Text
                x="50%" // Center horizontally
                y="50%" // Center vertically
                alignmentBaseline="middle" // Align text vertically
                textAnchor="middle" // Align text horizontally
                fontFamily="Roboto-Regular,Roboto"
                fontSize="10"
                fill="#fff"
                fontWeight="600"
            >
                {`${rate}% Complete`}
            </Text>
        </Svg>
    );
};


export const RightArrowIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 24}
        height={w || 24}
        viewBox="-0.5 0 25 25"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            d="M12 22.4199C17.5228 22.4199 22 17.9428 22 12.4199C22 6.89707 17.5228 2.41992 12 2.41992C6.47715 2.41992 2 6.89707 2 12.4199C2 17.9428 6.47715 22.4199 12 22.4199Z"
            stroke={c || "#967E76"}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
        <Path
            d="M10.5596 8.41992L13.6196 11.29C13.778 11.4326 13.9047 11.6068 13.9914 11.8015C14.0781 11.9962 14.123 12.2068 14.123 12.4199C14.123 12.633 14.0781 12.8439 13.9914 13.0386C13.9047 13.2332 13.778 13.4075 13.6196 13.55L10.5596 16.4199"
            stroke={c || "#967E76"}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>

}

export const PlayIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 24}
        height={w || 24}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            d="M13.888 9.935C14.963 10.812 15.5 11.25 15.5 12s-.537 1.188-1.612 2.065c-.297.242-.591.47-.862.66-.237.167-.506.339-.784.508-1.073.652-1.609.978-2.09.617-.48-.36-.524-1.116-.612-2.628-.024-.427-.04-.846-.04-1.222s.016-.795.04-1.222c.088-1.512.132-2.267.612-2.628.481-.361 1.018-.035 2.09.617.278.169.547.341.784.508.27.19.565.418.862.66z"
            stroke={c || "#1C274C"}
            strokeWidth={1.5}
        />
        <Path
            d="M7 3.338A9.954 9.954 0 0112 2c5.523 0 10 4.477 10 10s-4.477 10-10 10S2 17.523 2 12c0-1.821.487-3.53 1.338-5"
            stroke={c || "#1C274C"}
            strokeWidth={1.5}
            strokeLinecap="round"
        />
    </Svg>
}

export const PauseIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 24}
        height={w || 24}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Circle
            opacity={0.5}
            cx={12}
            cy={12}
            r={10}
            stroke={c || "#1C274C"}
            strokeWidth={1.5}
        />
        <Path
            d="M8 9.5c0-.466 0-.699.076-.883a1 1 0 01.541-.54C8.801 8 9.034 8 9.5 8s.699 0 .883.076a1 1 0 01.54.541c.077.184.077.417.077.883v5c0 .466 0 .699-.076.883a1 1 0 01-.541.54C10.199 16 9.966 16 9.5 16s-.699 0-.883-.076a1 1 0 01-.54-.541C8 15.199 8 14.966 8 14.5v-5zM13 9.5c0-.466 0-.699.076-.883a1 1 0 01.541-.54C13.801 8 14.034 8 14.5 8s.699 0 .883.076a1 1 0 01.54.541c.077.184.077.417.077.883v5c0 .466 0 .699-.076.883a1 1 0 01-.541.54c-.184.077-.417.077-.883.077s-.699 0-.883-.076a1 1 0 01-.54-.541C13 15.199 13 14.966 13 14.5v-5z"
            stroke={c || "#1C274C"}
            strokeWidth={1.5}
        />
    </Svg>
}

export const AttachIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 24}
        height={w || 24}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            opacity={0.4}
            d="M12.2 11.8l-1.41 1.41c-.78.78-.78 2.05 0 2.83.78.78 2.05.78 2.83 0l2.22-2.22a4.008 4.008 0 000-5.66 4.008 4.008 0 00-5.66 0l-2.42 2.42a3.428 3.428 0 000 4.85"
            stroke={c || "#292D32"}
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
        <Path
            d="M9 22h6c5 0 7-2 7-7V9c0-5-2-7-7-7H9C4 2 2 4 2 9v6c0 5 2 7 7 7z"
            stroke={c || "#292D32"}
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
}

export const MicIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 24}
        height={w || 24}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            d="M19.75 11.453a.75.75 0 00-1.5 0h1.5zm-14 0a.75.75 0 00-1.5 0h1.5zM11.25 21a.75.75 0 101.5 0h-1.5zm7-9.547c0 3.73-2.84 6.675-6.25 6.675v1.5c4.321 0 7.75-3.702 7.75-8.175h-1.5zM12 18.128c-3.41 0-6.25-2.946-6.25-6.675h-1.5c0 4.473 3.429 8.175 7.75 8.175v-1.5zm-.75.75V21h1.5v-2.122h-1.5z"
            fill="#363853"
        />
        <Path
            d="M12.45 15.632l.106.743-.106-.743zm-.891 0l.107-.742-.107.742zm-.007-12.6l-.108-.741.108.742zm.904 0l.109-.741-.109.742zm-4.576 8.88l-.742.11.742-.11zm0-5.155l-.742-.11.742.11zm8.246.017l.742-.108-.742.108zm0 5.122l-.742-.109.742.109zm-3.577 3.722l-.106-.742.107.742zm.004-12.571l-.108.742.108-.742zm-1.113.002l.108.742-.108-.742zm.004 12.567l-.107.742.107-.742zm.104-11.825l.112-.016-.216-1.484-.112.016.216 1.484zm.8-.016l.097.014.216-1.484-.096-.014-.217 1.484zm.095 11.1l-.1.015.213 1.485.1-.015-.213-1.484zm-.777.015l-.116-.017-.213 1.485.116.017.213-1.485zm.677 0a2.39 2.39 0 01-.678 0l-.212 1.485c.366.052.737.052 1.103 0l-.213-1.485zM11.66 3.775c.229-.033.46-.033.688 0l.216-1.484a3.888 3.888 0 00-1.12 0l.216 1.484zm-3.038 8.028a16.946 16.946 0 010-4.937l-1.484-.218a18.446 18.446 0 000 5.374l1.484-.219zm6.762-4.92c.237 1.624.237 3.28 0 4.904l1.485.217c.258-1.769.258-3.57 0-5.338l-1.485.216zm0 4.904c-.24 1.642-1.458 2.876-2.94 3.089l.212 1.484c2.193-.314 3.885-2.11 4.213-4.356l-1.485-.217zm1.485-5.121c-.328-2.245-2.017-4.043-4.208-4.361l-.216 1.484c1.482.216 2.7 1.452 2.94 3.093l1.484-.216zm-8.247.2c.24-1.632 1.452-2.86 2.926-3.075l-.216-1.484c-2.182.317-3.865 2.106-4.194 4.34l1.484.22zm-1.484 5.156c.33 2.237 2.016 4.023 4.2 4.336l.212-1.485c-1.475-.211-2.688-1.437-2.928-3.07l-1.484.219z"
            fill="#0095FF"
        />
    </Svg>
}

export const SendIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 24}
        height={w || 24}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            d="M10.3 13.695l9.802-9.798m-9.523 10.239l2.223 4.444c.537 1.075.806 1.612 1.144 1.756a1 1 0 00.903-.061c.316-.188.51-.757.898-1.893l4.2-12.298c.338-.99.506-1.485.39-1.813a1 1 0 00-.609-.61c-.328-.115-.823.054-1.813.392l-12.297 4.2c-1.137.387-1.705.581-1.893.897a1 1 0 00-.061.904c.144.338.681.607 1.755 1.143l4.445 2.223c.177.088.265.133.342.192a1 1 0 01.182.181c.059.077.103.166.191.343z"
            stroke={c || "#000"}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
}

export const TickIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 24}
        height={w || 24}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            d="M7.294 12.958l3.21 3.21L17.674 9"
            stroke={c || "#000"}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
        <Circle cx={12} cy={12} r={10} stroke={c || "#000"} strokeWidth={2} />
    </Svg>
}

export const CrossIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 24}
        height={w || 24}
        viewBox="0 0 32 32"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path fill={c || '#000'} d="M0 16q0 3.264 1.28 6.208t3.392 5.12 5.12 3.424T16 32t6.208-1.248 5.12-3.424 3.392-5.12T32 16t-1.28-6.208-3.392-5.12T22.24 1.28 16 0q-3.264 0-6.208 1.28t-5.12 3.392-3.392 5.12T0 16zm4 0q0-3.264 1.6-6.016t4.384-4.352T16 4t6.016 1.632T26.4 9.984 28 16t-1.6 6.048-4.384 4.352T16 28t-6.016-1.6T5.6 22.048 4 16zm5.76 4.256q0 .832.576 1.408t1.44.608 1.408-.608L16 18.848l2.816 2.816q.576.608 1.408.608t1.44-.608.576-1.408-.576-1.408L18.816 16l2.848-2.816q.576-.576.576-1.408t-.576-1.408-1.44-.608-1.408.608L16 13.184l-2.816-2.816q-.576-.608-1.408-.608t-1.44.608-.576 1.408.576 1.408L13.184 16l-2.848 2.848q-.576.576-.576 1.408z" />
    </Svg>
}

export const CameraIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 24}
        height={w || 24}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M9.778 21h4.444c3.121 0 4.682 0 5.803-.735a4.408 4.408 0 001.226-1.204c.749-1.1.749-2.633.749-5.697 0-3.065 0-4.597-.749-5.697a4.407 4.407 0 00-1.226-1.204c-.72-.473-1.622-.642-3.003-.702-.659 0-1.226-.49-1.355-1.125A2.064 2.064 0 0013.634 3h-3.268c-.988 0-1.839.685-2.033 1.636-.129.635-.696 1.125-1.355 1.125-1.38.06-2.282.23-3.003.702A4.405 4.405 0 002.75 7.667C2 8.767 2 10.299 2 13.364c0 3.064 0 4.596.749 5.697.324.476.74.885 1.226 1.204C5.096 21 6.657 21 9.778 21zM12 9.273c-2.301 0-4.167 1.831-4.167 4.09 0 2.26 1.866 4.091 4.167 4.091 2.301 0 4.167-1.831 4.167-4.09 0-2.26-1.866-4.091-4.167-4.091zm0 1.636c-1.38 0-2.5 1.099-2.5 2.455 0 1.355 1.12 2.454 2.5 2.454s2.5-1.099 2.5-2.454c0-1.356-1.12-2.455-2.5-2.455zm4.722-.818c0-.452.373-.818.834-.818h1.11c.46 0 .834.366.834.818a.826.826 0 01-.833.818h-1.111a.826.826 0 01-.834-.818z"
            fill="#1C274C"
        />
    </Svg>
}

export const GalleryIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 24}
        height={w || 24}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            d="M22 13.438c0 3.77 0 5.656-1.172 6.828-1.171 1.172-3.057 1.172-6.828 1.172h-4c-3.771 0-5.657 0-6.828-1.172C2 19.094 2 17.209 2 13.438 2 9.665 2 7.78 3.172 6.609 4.343 5.438 6.229 5.438 10 5.438h4c3.771 0 5.657 0 6.828 1.171.664.664.952 1.556 1.076 2.891"
            stroke="#1C274C"
            strokeWidth={1.5}
            strokeLinecap="round"
        />
        <Path
            d="M3.988 6c.112-.931.347-1.574.837-2.063C5.765 3 7.279 3 10.307 3h3.211c3.028 0 4.541 0 5.482.937.49.489.725 1.132.837 2.063"
            stroke="#1C274C"
            strokeWidth={1.5}
        />
        <Circle
            cx={17.5}
            cy={9.9375}
            r={1.5}
            stroke="#1C274C"
            strokeWidth={1.5}
        />
        <Path
            d="M2 13.938l1.752-1.533a2.3 2.3 0 013.14.105l4.29 4.29a2 2 0 002.564.221l.299-.21a3 3 0 013.731.226l3.224 2.9"
            stroke="#1C274C"
            strokeWidth={1.5}
            strokeLinecap="round"
        />
    </Svg>
}


export const IndiaFlagIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 36}
        height={w || 36}
        viewBox="0 0 36 36"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="iconify iconify--twemoji"
        {...props}
    >
        <Path fill="#138808" d="M0 27a4 4 0 004 4h28a4 4 0 004-4v-4H0v4z" />
        <Path fill="#EEE" d="M0 13h36v10H0z" />
        <Path fill="#F93" d="M36 13V9a4 4 0 00-4-4H4a4 4 0 00-4 4v4h36z" />
        <Circle fill="navy" cx={18} cy={18} r={4} />
        <Circle fill="#EEE" cx={18} cy={18} r={3} />
        <Path
            fill="#6666B3"
            d="M18 15l.146 2.264 1.001-2.035-.73 2.147 1.704-1.498-1.497 1.705 2.147-.731-2.035 1.002L21 18l-2.264.146 2.035 1.001-2.147-.73 1.497 1.704-1.704-1.497.73 2.147-1.001-2.035L18 21l-.146-2.264-1.002 2.035.731-2.147-1.705 1.497 1.498-1.704-2.147.73 2.035-1.001L15 18l2.264-.146-2.035-1.002 2.147.731-1.498-1.705 1.705 1.498-.731-2.147 1.002 2.035z"
        />
        <Circle fill="navy" cx={18} cy={18} r={1} />
    </Svg>
}

export const AppleIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 20}
        height={w || 20}
        viewBox="-1.5 0 20 20"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            d="M57.57 7282.193c.73-.845 1.221-2.022 1.087-3.193-1.05.04-2.322.671-3.075 1.515-.677.749-1.267 1.946-1.108 3.094 1.172.087 2.368-.57 3.097-1.416m2.628 7.432c.03 3.027 2.77 4.034 2.801 4.047-.022.07-.438 1.435-1.444 2.845-.87 1.218-1.774 2.43-3.196 2.457-1.398.025-1.848-.794-3.447-.794-1.597 0-2.097.768-3.42.819-1.373.049-2.42-1.318-3.296-2.532-1.794-2.483-3.164-7.017-1.324-10.077.915-1.52 2.548-2.482 4.321-2.506 1.348-.025 2.621.869 3.445.869.825 0 2.372-1.075 3.998-.917.68.027 2.591.263 3.818 1.984-.1.059-2.28 1.275-2.256 3.805"
            transform="translate(-102 -7439) translate(56 160)"
            fill="#000"
            stroke="none"
            strokeWidth={1}
            fillRule="evenodd"
        />
    </Svg>
}

export const CallPickIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 24}
        height={w || 24}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M17.355 22.232c-2.02-.506-6.156-1.933-9.905-5.682-3.75-3.749-5.176-7.884-5.682-9.904C1.477 5.485 2 4.364 2.888 3.73l2.329-1.663a3 3 0 014.21.734l1.466 2.117a2 2 0 01-.482 2.766l-1.169.835c.177.676.727 2.066 2.45 3.789 1.723 1.723 3.113 2.273 3.79 2.45l.834-1.17a2 2 0 012.766-.481l2.117 1.466a3 3 0 01.734 4.21l-1.663 2.328c-.634.888-1.755 1.412-2.915 1.121zm-8.491-7.096c3.41 3.41 7.172 4.704 8.977 5.156.263.066.582-.036.802-.343l1.663-2.328a1 1 0 00-.245-1.404l-2.117-1.466-.896 1.255c-.366.512-1.043.914-1.832.744-.984-.212-2.803-.893-4.938-3.028S7.462 9.768 7.25 8.784c-.17-.789.232-1.466.744-1.832l1.255-.896L7.783 3.94a1 1 0 00-1.404-.245L4.051 5.357c-.307.22-.41.539-.343.802.452 1.805 1.747 5.568 5.156 8.977z"
            fill="#000"
        />
        <Path
            d="M18.414 7H21a1 1 0 110 2h-4a2 2 0 01-2-2V3a1 1 0 112 0v2.586l4.255-4.255a1 1 0 111.414 1.414L18.414 7z"
            fill="#000"
        />
    </Svg>
}

export const CallCutIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 24}
        height={w || 24}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            d="M10 1a1 1 0 110 2H8.414l3.629 3.629 5.336-5.336a1 1 0 111.414 1.414l-5.334 5.334a2 2 0 01-2.816.012 2.072 2.072 0 01-.08-.075L7 4.414V6a1 1 0 01-2 0V3a2 2 0 012-2h3z"
            fill="#0F0F0F"
        />
        <Path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 12c-5.16 0-8.988 1.886-10.726 2.94-1 .606-1.41 1.751-1.235 2.811l.458 2.78c.268 1.626 1.799 2.716 3.402 2.42l2.466-.453a1.968 1.968 0 001.571-2.262l-.23-1.395c.588-.348 1.923-.932 4.294-.932 2.371 0 3.706.584 4.294.932l-.23 1.395a1.968 1.968 0 001.571 2.262l2.466.454c1.603.295 3.134-.795 3.402-2.421l.458-2.78c.175-1.06-.236-2.205-1.235-2.81C20.988 13.886 17.16 12 12 12zm-9.726 4.63c1.554-.942 5.034-2.66 9.726-2.66 4.692 0 8.172 1.718 9.726 2.66.227.138.375.431.315.798l-.458 2.779a.974.974 0 01-1.134.807l-2.465-.454.246-1.497c.1-.612-.088-1.363-.748-1.794-.823-.537-2.543-1.33-5.482-1.33s-4.659.793-5.482 1.33c-.66.43-.849 1.182-.748 1.794l.246 1.497-2.465.454a.974.974 0 01-1.134-.807l-.458-2.78c-.06-.366.089-.66.316-.797z"
            fill="#0F0F0F"
        />
    </Svg>
}
export const BackwardIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 60}
        height={w || 60}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            opacity={0.7}
            d="M22 8.34v7.32c0 1.5-1.63 2.44-2.93 1.69l-3.17-1.83-3.17-1.83-.49-.28v-2.82l.49-.28 3.17-1.83 3.17-1.83c1.3-.75 2.93.19 2.93 1.69z"
            fill={c || "#eee"}
        />
        <Path
            opacity={0.9}
            d="M12.24 8.34v7.32c0 1.5-1.63 2.44-2.92 1.69l-3.18-1.83-3.17-1.83c-1.29-.75-1.29-2.63 0-3.38l3.17-1.83 3.18-1.83c1.29-.75 2.92.19 2.92 1.69z"
            fill="#fff"
        />
    </Svg>
}


export const CloseIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 24}
        height={w || 24}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M22 12c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10zM8.97 8.97a.75.75 0 011.06 0L12 10.94l1.97-1.97a.75.75 0 011.06 1.06L13.06 12l1.97 1.97a.75.75 0 01-1.06 1.06L12 13.06l-1.97 1.97a.75.75 0 01-1.06-1.06L10.94 12l-1.97-1.97a.75.75 0 010-1.06z"
            fill="#1C274C"
        />
    </Svg>
}

export const HelpServiceIcon = ({ c, w, ...props }) => {
    return <Svg
        width={w || 24}
        height={w || 24}
        viewBox="0 0 64 64"
        data-name="Layer 1"
        id="Layer_1"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Defs></Defs>
        <Path
            className="cls-5"
            d="M26.58 39.04l-3 1.29c-1.01.43-2.15.43-3.15 0l-3-1.29a4.002 4.002 0 01-2.42-3.68V30c0-3.31 2.69-6 6-6h2c3.31 0 6 2.69 6 6v5.36c0 1.6-.95 3.05-2.42 3.68z"
        />
        <Path
            className="cls-7"
            d="M35.14 45c-1.82-1.85-4.35-3-7.14-3h-3c0 1.66-1.34 3-3 3s-3-1.34-3-3h-3c-5.52 0-10 4.48-10 10v7h22l4-14h3.14z"
        />
        <Path className="cls-5" fill="#fff" d="M17 55h2c1.1 0 2 .9 2 2v2h-4v-4z" />
        <Path
            className="cls-7"
            fill="#fff"
            d="M12 31.73c-.29.17-.64.27-1 .27-1.1 0-2-.9-2-2s.9-2 2-2c.42 0 .81.13 1.14.36M32 31.73c.29.17.64.27 1 .27 1.1 0 2-.9 2-2s-.9-2-2-2c-.42 0-.81.13-1.14.36"
        />
        <Path
            d="M19 39.71l1.42.61c1.01.44 2.15.44 3.16 0l1.42-.61V42c0 1.66-1.34 3-3 3s-3-1.34-3-3v-2.29z"
            fill="#bc6c25"
        />
        <Path d="M28 59L32 45 54 45 50 59" fill="#fff" />
        <Path
            className="cls-7"
            d="M28.4 27.38h-.01c-.57-.23-1.23-.38-2.06-.38-4.33 0-4.33 4-8.67 4-1.13 0-1.97-.27-2.66-.67V30c0-3.31 2.69-6 6-6h2a5.99 5.99 0 015.39 3.38h.01z"
        />
        <Path
            d="M29 34.6V30c0-3.31-2.69-6-6-6h-2c-3.31 0-6 2.69-6 6v4h-2c-.55 0-1-.45-1-1v-3c0-5.52 4.48-10 10-10 2.76 0 5.26 1.12 7.07 2.93S32 27.24 32 30v3.18c0 .48-.34.89-.8.98l-2.2.44z"
            fill="#e7ecef"
        />
        <Path className="cls-4" fill="#fff" d="M41 51c.55 0 1 .45 1 1s-.45 1-1 1v-2z" />
        <Path
            d="M22 36c-.11-.54.24-1.07.78-1.18L31 33.18v-2.86c0-4.79-3.61-8.98-8.38-9.3C17.38 20.67 13 24.83 13 30v3h2v2h-2c-1.1 0-2-.9-2-2v-2.68c0-5.72 4.24-10.74 9.94-11.27C27.48 18.43 33 23.58 33 30v3.18a2 2 0 01-1.61 1.96l-8.22 1.64c-.54.11-1.07-.24-1.18-.78zM22 59h-2v-2c0-.55-.45-1-1-1h-7c-.55 0-1-.45-1-1v-4c0-.27.11-.52.29-.71L12.58 49a.996.996 0 111.41 1.41l-1 1V54h6c1.66 0 3 1.34 3 3v2z"
            fill="#6096ba"
        />
        <Path className="cls-4" fill="#fff" d="M4 59H54V61H4z" />
        <Path
            className="cls-7"
            fill="#fff"
            d="M37 10.45l3.07-1.02c.72-.24 1.51-.05 2.05.48L53.1 20.89c.54.54.72 1.33.48 2.05l-1.02 3.07 4.24 4.24 2.64-4.39c.94-1.57.7-3.59-.6-4.89L42.03 4.17a3.993 3.993 0 00-4.89-.6l-4.39 2.64 4.24 4.24z"
        />
        <Path
            className="cls-4"
            d="M33.46 13.98c-.57-.57-.88-1.32-.88-2.12s.31-1.55.88-2.12l1.41 1.42c-.19.19-.29.44-.29.71s.1.52.29.71L33.46 14z"
        />
        <Path
            className="cls-4"
            d="M31.34 16.11a6.011 6.011 0 010-8.49l1.41 1.41a4.008 4.008 0 000 5.66l-1.41 1.41z"
        />
        <Path
            className="cls-4"
            d="M29.22 18.23c-3.51-3.51-3.51-9.22 0-12.73l1.41 1.41a7.007 7.007 0 000 9.9l-1.41 1.41zM51.14 30.42c-.77 0-1.54-.29-2.12-.88l1.41-1.42c.39.39 1.02.39 1.42 0l1.41 1.42a3 3 0 01-2.12.88z"
        />
        <Path
            className="cls-4"
            d="M51.14 33.42c-1.54 0-3.07-.58-4.24-1.75l1.41-1.41a4.008 4.008 0 005.66 0l1.41 1.41a5.98 5.98 0 01-4.24 1.75z"
        />
        <Path
            className="cls-4"
            d="M51.14 36.42c-2.3 0-4.61-.88-6.36-2.63l1.41-1.41a7.007 7.007 0 009.9 0l1.41 1.41a8.98 8.98 0 01-6.36 2.63z"
        />
    </Svg>
}

export const DropDownIcon = ({ c, w, ...props }) => {
    return <Svg
        height={w || 24}
        width={w || 24}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 512.001 512.001"
        xmlSpace="preserve"
        {...props}
    >
        <Path
            d="M209.455 139.637H23.273C10.42 139.637 0 150.057 0 162.909c0 12.853 10.42 23.273 23.273 23.273h186.182c12.853 0 23.273-10.42 23.273-23.273-.001-12.852-10.421-23.272-23.273-23.272zM209.455 232.728H23.273C10.42 232.728 0 243.148 0 256c0 12.853 10.42 23.273 23.273 23.273h186.182c12.853 0 23.273-10.42 23.273-23.273-.001-12.852-10.421-23.272-23.273-23.272zM209.455 325.819H23.273C10.42 325.819 0 336.239 0 349.091s10.42 23.273 23.273 23.273h186.182c12.853 0 23.273-10.42 23.273-23.273s-10.421-23.272-23.273-23.272zM510.228 200.549a23.274 23.274 0 00-21.501-14.367H302.545a23.274 23.274 0 00-16.455 39.73l93.091 93.091a23.195 23.195 0 0016.455 6.816 23.186 23.186 0 0016.455-6.817l93.091-93.091a23.267 23.267 0 005.046-25.362z"
            fill={c || "#fff"}
        />
    </Svg>
}

export const AddIcon2 = ({ w, c, ...props }) => {
    return <Svg
        width={w || 24}
        height={w || 24}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Circle cx={12} cy={12} r={11.5} fill="#fff" stroke="#000" />
        <Path d="M12 6v12M18 12H6" stroke="#000" strokeLinecap="round" />
    </Svg>
};

export const CameraIcon2 = ({ w, h, c, ...props }) => {
    return <Svg
        width={w || 25}
        height={h || 14}
        viewBox="0 0 25 14"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            d="M15 14H2a2 2 0 01-2-2V2a2 2 0 012-2h13a2 2 0 012 2v10a2 2 0 01-2 2zM19 3.998v6l4.445 2.964A.999.999 0 0025 12.13V1.867a1 1 0 00-1.555-.832L19 3.998z"
            fill={c || "#000"}
        />
    </Svg>
};


export const ChatIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 20}
        height={w || 16}
        viewBox="0 0 20 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            d="M17.444 5.15c.11.524.174 1.062.174 1.614 0 4.269-3.425 7.827-7.935 8.59a8.118 8.118 0 006.164.073c1.158.418 2.423.527 3.47.527a9.5 9.5 0 01-1.192-1.962C19.285 12.897 20 11.446 20 9.849c0-1.888-.996-3.571-2.556-4.699zm-1.701 1.614C15.742 3.03 12.218 0 7.87 0 3.524 0 0 3.03 0 6.764c0 1.95.964 3.7 2.499 4.935A10.488 10.488 0 01.892 14.57c1.573 0 3.598-.219 5.157-1.231.586.12 1.195.19 1.822.19 4.348-.001 7.871-3.029 7.871-6.766z"
            fill="#000"
        />
    </Svg>
}

export const EndIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 50}
        height={w || 50}
        viewBox="0 0 50 50"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Circle cx={25} cy={25} r={25} fill="#C92F38" />
        <Path
            d="M16.719 29.218l2.24-1.713a2.195 2.195 0 00.867-1.707l.054-2.87a16.593 16.593 0 0110.277.195l-.055 2.885c-.012.67.28 1.308.802 1.739l2.158 1.78a2.207 2.207 0 002.935-.116l1.375-1.324c.898-.864.925-2.33.005-3.174-6.954-6.38-17.597-6.573-24.78-.47-.951.81-.98 2.276-.115 3.173l1.324 1.375c.764.81 2.019.904 2.913.227z"
            fill="#fff"
        />
    </Svg>
};


export const MicIcon2 = ({ w, c, ...props }) => {
    return <Svg
        width={w || 12}
        height={w || 16}
        viewBox="0 0 12 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            d="M6 10.286c1.414 0 2.571-1.105 2.571-2.454V2.454C8.571 1.104 7.414 0 6 0 4.586 0 3.429 1.104 3.429 2.454v5.378c0 1.35 1.157 2.454 2.571 2.454zm4.543-2.695c0 2.454-2.186 4.172-4.543 4.172s-4.543-1.718-4.543-4.172H0c0 2.781 2.314 5.113 5.143 5.48V16h1.714v-2.928C9.686 12.662 12 10.372 12 7.59h-1.457z"
            fill={c || "#000"}
        />
    </Svg>
};

export const SpeakerIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 25}
        height={w || 19}
        viewBox="0 0 25 19"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            d="M1 4.92h4l5.875-4.7A1 1 0 0112.5 1v16.84a1 1 0 01-1.625.78L5 13.92H1a1 1 0 01-1-1v-7a1 1 0 011-1z"
            fill={c || "#000"}
        />
        <Path
            d="M17.803 4.113a7.503 7.503 0 010 10.606M20.632 1.285a11.504 11.504 0 010 16.264M14.975 6.941a3.502 3.502 0 010 4.95"
            stroke={c || "#000"}
            strokeWidth={2}
            strokeMiterlimit={10}
        />
    </Svg>
};


export const AcceptCallIcon = ({ w, c, ...props }) => {
    return <Svg
        xmlns="http://www.w3.org/2000/svg"
        width={w || 20}
        height={w || 20}
        viewBox="0 0 256 256"
        {...props}
    >
        <G
            stroke="none"
            strokeWidth={0}
            strokeDasharray="none"
            strokeLinecap="butt"
            strokeLinejoin="miter"
            strokeMiterlimit={10}
            fill="none"
            fillRule="nonzero"
            opacity={1}
        >
            <Path
                d="M45 90C20.187 90 0 69.813 0 45S20.187 0 45 0s45 20.187 45 45-20.187 45-45 45z"
                transform="matrix(2.81 0 0 2.81 1.407 1.407)"
                stroke="none"
                strokeWidth={1}
                strokeDasharray="none"
                strokeLinecap="butt"
                strokeLinejoin="miter"
                strokeMiterlimit={10}
                fill={c || "#0e9b0a"}
                fillRule="nonzero"
                opacity={1}
            />
            <Path
                d="M61.884 68.284l5.296-2.671c2.519-1.271 2.821-4.747.559-6.433l-7.994-5.959a3.796 3.796 0 00-4.137-.261l-2.322 1.312c-1.114.63-2.478.671-3.607.07-6.1-3.247-10.773-7.921-14.021-14.021-.601-1.129-.56-2.493.07-3.607l1.312-2.322a3.798 3.798 0 00-.261-4.137l-5.959-7.994c-1.686-2.262-5.163-1.96-6.433.559l-2.671 5.296c-1.248 2.475-1.317 5.392-.146 7.904 6.872 14.734 17.676 25.538 32.41 32.41 2.512 1.172 5.429 1.103 7.904-.146z"
                transform="matrix(2.81 0 0 2.81 1.407 1.407)"
                stroke="none"
                strokeWidth={1}
                strokeDasharray="none"
                strokeLinecap="butt"
                strokeLinejoin="miter"
                strokeMiterlimit={10}
                fill="#fff"
                fillRule="nonzero"
                opacity={1}
            />
        </G>
    </Svg>
};

export const RejectCallIcon = ({ w, c, ...props }) => {
    return <Svg
        xmlns="http://www.w3.org/2000/svg"
        width={w || 20}
        height={w || 20}
        viewBox="0 0 256 256"
        {...props}
    >
        <G
            transform="matrix(2.81 0 0 2.81 1.407 1.407)"
            stroke="none"
            strokeWidth={0}
            strokeDasharray="none"
            strokeLinecap="butt"
            strokeLinejoin="miter"
            strokeMiterlimit={10}
            fill="none"
            fillRule="nonzero"
            opacity={1}
        >
            <Circle
                cx={45}
                cy={45}
                r={45}
                stroke="none"
                strokeWidth={1}
                strokeDasharray="none"
                strokeLinecap="butt"
                strokeLinejoin="miter"
                strokeMiterlimit={10}
                fill={c || "#ed2121"}
                fillRule="nonzero"
                opacity={1}
            />
            <Path
                d="M57.332 70.088c-1.955.001-4.074-.313-6.32-.946-6.303-1.777-12.904-5.885-18.586-11.568-5.682-5.682-9.79-12.283-11.568-18.586-1.84-6.528-.978-11.999 2.429-15.406.124-.124.25-.244.38-.36a.983.983 0 01.112-.131l1.819-1.819a4.61 4.61 0 013.282-1.36 4.61 4.61 0 013.282 1.36l6.976 6.977a4.647 4.647 0 010 6.563L36.149 37.8a1.934 1.934 0 000 2.732L49.468 53.85c.729.729 2.002.729 2.732 0l2.988-2.988a4.649 4.649 0 016.564-.001l6.977 6.977c.876.876 1.359 2.042 1.359 3.281s-.483 2.405-1.359 3.281l-1.819 1.819a1.18 1.18 0 01-.133.114c-.117.13-.236.256-.36.379-2.235 2.236-5.359 3.376-9.085 3.376z"
                stroke="none"
                strokeWidth={1}
                strokeDasharray="none"
                strokeLinecap="butt"
                strokeLinejoin="miter"
                strokeMiterlimit={10}
                fill="#fff"
                fillRule="nonzero"
                opacity={1}
            />
        </G>
    </Svg>
};




export const PollIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 24}
        height={w || 24}
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            d="M11.752 2a2.752 2.752 0 012.752 2.751V19.25a2.752 2.752 0 01-5.504 0V4.751A2.752 2.752 0 0111.752 2zm7 5a2.752 2.752 0 012.752 2.751v9.499a2.752 2.752 0 01-5.504 0V9.751A2.752 2.752 0 0118.752 7zm-14 5a2.752 2.752 0 012.752 2.751v4.499a2.752 2.752 0 01-5.504 0v-4.499A2.752 2.752 0 014.752 12zm7-8.5c-.692 0-1.252.56-1.252 1.251V19.25a1.252 1.252 0 002.504 0V4.751c0-.691-.56-1.251-1.252-1.251zm7 5c-.692 0-1.252.56-1.252 1.251v9.499a1.252 1.252 0 002.504 0V9.751c0-.691-.56-1.251-1.252-1.251zm-14 5c-.692 0-1.252.56-1.252 1.251v4.499a1.252 1.252 0 002.504 0v-4.499c0-.691-.56-1.251-1.252-1.251z"
            fill={c || "#212121"}
            fillRule="nonzero"
            stroke="none"
            strokeWidth={1}
        />
    </Svg>
};



export const DeleteIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 20}
        height={w || 20}
        viewBox="0 -5 32 32"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            d="M540.647 1159.24a1.002 1.002 0 11-1.415 1.42l-2.239-2.24-2.268 2.27c-.394.39-1.033.39-1.427 0a1.013 1.013 0 010-1.43l2.268-2.27-2.239-2.23a1.002 1.002 0 111.415-1.42l2.239 2.24 2.3-2.3a1.016 1.016 0 011.427 0c.395.4.395 1.03 0 1.43l-2.3 2.3 2.239 2.23zm5.349-13.24h-17.945c-.28-.02-.566.07-.78.28l-8.986 9.94a.989.989 0 00-.287.76c-.015.28.076.56.287.77l8.986 9.94c.196.19.452.29.708.29v.02h18.017a4.002 4.002 0 004.004-4v-14c0-2.21-1.793-4-4.004-4z"
            transform="translate(-518 -1146)"
            fill={c || "#000"}
            stroke="none"
            strokeWidth={1}
            fillRule="evenodd"
        />
    </Svg>
};



export const CameraSwitchIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 24}
        height={w || 24}
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path d="M21 6h-1.5a.5.5 0 01-.5-.5A1.502 1.502 0 0017.5 4h-6A1.502 1.502 0 0010 5.5a.5.5 0 01-.5.5H8V5H4v1H3a2.002 2.002 0 00-2 2v10a2.002 2.002 0 002 2h18a2.002 2.002 0 002-2V8a2.002 2.002 0 00-2-2zm1 12a1.001 1.001 0 01-1 1H3a1.001 1.001 0 01-1-1V8a1.001 1.001 0 011-1h2V6h2v1h2.5A1.502 1.502 0 0011 5.5a.5.5 0 01.5-.5h6a.5.5 0 01.5.5A1.502 1.502 0 0019.5 7H21a1.001 1.001 0 011 1zM8.2 13h-1a4.796 4.796 0 018.8-2.644V9h1v3h-3v-1h1.217A3.79 3.79 0 008.2 13zm7.6 0h1A4.796 4.796 0 018 15.644V17H7v-3h3v1H8.783a3.79 3.79 0 007.017-2z" />
        <Path fill="none" d="M0 0h24v24H0z" />
    </Svg>
}

export const CrossIcon2 = ({ w, c, ...props }) => {
    return <Svg
        width={w || 22}
        height={w || 22}
        viewBox="0 -0.5 25 25"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            d="M6.97 16.47a.75.75 0 101.06 1.06l-1.06-1.06zm6.06-3.94a.75.75 0 10-1.06-1.06l1.06 1.06zm-1.06-1.06a.75.75 0 101.06 1.06l-1.06-1.06zm6.06-3.94a.75.75 0 00-1.06-1.06l1.06 1.06zm-5 3.94a.75.75 0 10-1.06 1.06l1.06-1.06zm3.94 6.06a.75.75 0 101.06-1.06l-1.06 1.06zm-5-5a.75.75 0 101.06-1.06l-1.06 1.06zM8.03 6.47a.75.75 0 00-1.06 1.06l1.06-1.06zm0 11.06l5-5-1.06-1.06-5 5 1.06 1.06zm5-5l5-5-1.06-1.06-5 5 1.06 1.06zm-1.06 0l5 5 1.06-1.06-5-5-1.06 1.06zm1.06-1.06l-5-5-1.06 1.06 5 5 1.06-1.06z"
            fill={c || "#000"}
        />
    </Svg>
}

export const SeenDeliveredTickIcon = ({ status, w, c, ...props }) => {
    // status : not_sent, sent, delivered, seen
    const _color = (status == "sent") ? "#5E5E5E" : ((status == "delivered") ? "#5E5E5E" : "#4169E1");

    if (status == 'not_sent') {
        return <Svg
            style={{ marginLeft: 8 }}
            width={w || 16}
            height={w || 16}
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            {...props}
        >
            <Path
                d="M4.516 7A9 9 0 1012 3v3m0 6L8 8"
                stroke="#5E5E5E"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    }
    if (status == "sent") {
        return <Svg
            style={{ marginLeft: 8 }}
            width={w || 18}
            height={w || 18}
            viewBox="0 0 16 16"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            stroke={_color}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            {...props}
        >
            <Path d="M2.75 8.75L6.25 12.25 13.25 4.75" />
        </Svg>
    }

    return <Svg
        style={{ marginTop: -4, marginLeft: 8 }}
        width={w || 20}
        height={w || 20}
        viewBox="0 0 16 16"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        stroke={_color}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        {...props}
    >
        <Path d="M1.75 9.75l2.5 2.5m3.5-4l2.5-2.5m-4.5 4l2.5 2.5 6-6.5" />
    </Svg>
}

export const SafeLockIcon = ({ w, c, ...props }) => {
    return <Svg
        height={w || 24}
        width={w || 24}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 491.518 491.518"
        xmlSpace="preserve"
        {...props}
    >
        <Path
            d="M399.399 220.824H92.121c-15.656 0-28.349 12.692-28.349 28.349v213.996c0 15.657 12.693 28.349 28.349 28.349h307.277c15.655 0 28.348-12.692 28.348-28.349V249.173c0-15.657-12.692-28.349-28.347-28.349z"
            fill="#dc8744"
        />
        <Path
            d="M331.839 133.833v69.744h47.753v-69.744C379.592 60.039 319.554 0 245.759 0v47.753c47.467 0 86.08 38.613 86.08 86.08z"
            fill="#3a556a"
        />
        <Path
            d="M159.679 203.577v-69.744c0-47.468 38.614-86.08 86.079-86.08V0c-73.794 0-133.832 60.039-133.832 133.833v69.744h47.753z"
            fill="#64798a"
        />
        <Path
            d="M399.399 203.577H245.76v270.695H399.4c15.655 0 28.348-12.692 28.348-28.349V231.927c-.002-15.657-12.694-28.35-28.349-28.35z"
            fill="#f6c358"
        />
        <Path
            d="M159.683 203.577H92.121c-15.656 0-28.349 12.692-28.349 28.349v213.996c0 15.657 12.693 28.349 28.349 28.349h153.637V203.577h-86.075z"
            fill="#fcd462"
        />
        <Path
            d="M278.164 297.611c0-17.896-14.507-32.405-32.405-32.405-17.896 0-32.405 14.508-32.405 32.405 0 11.505 6.035 21.547 15.072 27.297l-9.664 46.047h53.993l-9.663-46.047c9.037-5.751 15.072-15.792 15.072-27.297z"
            fill="#dc8744"
        />
    </Svg>
}

export const PhonePeIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 32}
        height={w || 32}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        xmlnsXlink="http://www.w3.org/1999/xlink"
        {...props}
    >
        <Path fill="url(#pattern0_564_226)" d="M0 0H32V32H0z" />
        <Defs>
            <Pattern
                id="pattern0_564_226"
                patternContentUnits="objectBoundingBox"
                width={1}
                height={1}
            >
                <Use xlinkHref="#image0_564_226" transform="scale(.00195)" />
            </Pattern>
            <Image
                id="image0_564_226"
                width={512}
                height={512}
                preserveAspectRatio="none"
                xlinkHref="data:image/png;base64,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"
            />
        </Defs>
    </Svg>
}

export const GooglePayIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 30}
        height={w ? w - 5 : 25}
        viewBox="0 0 30 25"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        xmlnsXlink="http://www.w3.org/1999/xlink"
        {...props}
    >
        <Path fill="url(#pattern0_564_237)" d="M0 0H30V25H0z" />
        <Defs>
            <Pattern
                id="pattern0_564_237"
                patternContentUnits="objectBoundingBox"
                width={1}
                height={1}
            >
                <Use
                    xlinkHref="#image0_564_237"
                    transform="matrix(.00185 0 0 .00218 .02 .014)"
                />
            </Pattern>
            <Image
                id="image0_564_237"
                width={2560}
                height={459}
                preserveAspectRatio="none"
                xlinkHref="data:image/png;base64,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"
            />
        </Defs>
    </Svg>
}

export const UploadIcon = ({ w, c, ...props }) => {
    return <Svg
        width={w || 24}
        height={w || 24}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        <Path
            d="M17 17h.01m-1.41-3H18c.932 0 1.398 0 1.765.152a2 2 0 011.083 1.083C21 15.602 21 16.068 21 17c0 .932 0 1.398-.152 1.765a2 2 0 01-1.083 1.083C19.398 20 18.932 20 18 20H6c-.932 0-1.398 0-1.765-.152a2 2 0 01-1.083-1.083C3 18.398 3 17.932 3 17c0-.932 0-1.398.152-1.765a2 2 0 011.083-1.083C4.602 14 5.068 14 6 14h2.4m3.6 1V4m0 0l3 3m-3-3L9 7"
            stroke={c || "#000"}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
}