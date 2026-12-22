// Cho phép import file font trong repo; bundler của Remotion trả về URL của file.
declare module "*.ttf" {
  const src: string;
  export default src;
}
declare module "*.woff2" {
  const src: string;
  export default src;
}
