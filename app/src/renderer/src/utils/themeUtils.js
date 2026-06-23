

export function getThemeTextColor(hexColor) {
  const normalisedHex = hexColor.replace("#", "");

  if (normalisedHex.length !== 6) {
    return "#000000";
  }

  const red = parseInt(normalisedHex.slice(0, 2), 16) / 255;
  const green = parseInt(normalisedHex.slice(2, 4), 16) / 255;
  const blue = parseInt(normalisedHex.slice(4, 6), 16) / 255;

  const linearRed = red <= 0.03928 ? red / 12.92 : ((red + 0.055) / 1.055) ** 2.4;
  const linearGreen = green <= 0.03928 ? green / 12.92 : ((green + 0.055) / 1.055) ** 2.4;
  const linearBlue = blue <= 0.03928 ? blue / 12.92 : ((blue + 0.055) / 1.055) ** 2.4;

  const luminance = 0.2126 * linearRed + 0.7152 * linearGreen + 0.0722 * linearBlue;
  const contrastWithWhite = 1.05 / (luminance + 0.05);
  const contrastWithBlack = (luminance + 0.05) / 0.05;

  return contrastWithWhite >= contrastWithBlack ? "#ffffff" : "#000000";
}