// allow importing .lottie files as module URLs
declare module '*.lottie';
declare module '*.json';

// allow the lottie-player web component in JSX
declare namespace JSX {
  interface IntrinsicElements {
    'lottie-player': any;
  }
}
