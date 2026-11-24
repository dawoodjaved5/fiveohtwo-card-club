import LottieView from "lottie-react-native";
export function Celebration() {
  return (
    <LottieView
      source={require("../../assets/celebration.json")}
      autoPlay
      loop={false}
      style={{ width: 110, height: 100, alignSelf: "center" }}
    />
  );
}
