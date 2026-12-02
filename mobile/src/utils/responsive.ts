import { useWindowDimensions } from 'react-native';

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= 900;
  const isWide = width >= 640;

  return {
    width,
    height,
    isDesktop,
    isWide,
  };
}
