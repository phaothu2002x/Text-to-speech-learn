import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// Asset của từng video nằm ở data/projects/<id>/ (đường dẫn tính từ thư mục remotion/).
Config.setPublicDir("../data/projects");
