import React from "react";
import { StyleSheet, View } from "react-native";
import Svg, { G, Path, Rect, Circle, Text as SvgText } from "react-native-svg";

// Illustrative map for the offline preview. Live mode uses the native map.
export function CityMap() {
  return <View style={StyleSheet.absoluteFill}>
    <Svg width="100%" height="100%" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice">
      <Rect width={400} height={220} fill="#EDEAE3" />
      <G rotation={-17} origin="230,110">
        {Array.from({ length: 17 }, (_, i) => <Path key={"v"+i} d={`M${i*30-60} -100 V330`} stroke="#FFFFFF" strokeWidth={5} />)}
        {Array.from({ length: 13 }, (_, i) => <Path key={"h"+i} d={`M-100 ${i*24-50} H520`} stroke="#FFFFFF" strokeWidth={4} />)}
        <Rect x={220} y={78} width={25} height={20} fill="#BBDDA0" />
        <Rect x={280} y={150} width={25} height={20} fill="#BBDDA0" />
        <Path d="M-60 130 H500 M195 -80 V320" stroke="#D5D0C5" strokeWidth={9} />
        <Path d="M-60 130 H500 M195 -80 V320" stroke="#FFFFFF" strokeWidth={6} />
      </G>
      <Path d="M0 0 H122 Q110 34 89 58 Q82 97 46 118 Q28 145 0 152 Z" fill="#A7D8EE" />
      <Path d="M122 0 Q110 34 89 58 Q82 97 46 118 Q28 145 0 152" stroke="#FFFFFF" strokeWidth={4} fill="none" />
      <SvgText x={17} y={48} fill="#35657B" fontSize={10}>Baía do Guajará</SvgText>
      <SvgText x={251} y={53} fill="#65645E" fontSize={11}>Nazaré</SvgText>
      <SvgText x={117} y={145} fill="#65645E" fontSize={10}>Campina</SvgText>
      <SvgText x={254} y={138} fill="#33332F" fontSize={19} fontWeight="bold">Belém</SvgText>
      <Circle cx={208} cy={103} r={17} fill="#B8E900" opacity={0.32} />
      <Circle cx={208} cy={103} r={7} fill="#B8E900" stroke="#FFFFFF" strokeWidth={3} />
    </Svg>
  </View>;
}
