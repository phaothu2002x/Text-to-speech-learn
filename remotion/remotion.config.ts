import { Config } from "@remotion/cli/config";

// PNG + yuv420p: màu đúng trên mọi trình phát (JPEG cho ra dải màu yuvj420p).
Config.setVideoImageFormat("png");
Config.setPixelFormat("yuv420p");
Config.setColorSpace("bt709");
Config.setOverwriteOutput(true);
// Asset của từng video nằm ở data/projects/<id>/ (đường dẫn tính từ thư mục remotion/).
Config.setPublicDir("../data/projects");
