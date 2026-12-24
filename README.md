# 月迹 Yueji

一个面向手机竖屏的健康日历。你可以在同一个月历里查看体重、饮食、训练、经期和倒班，也可以在一台设备上分别记录两个人的日常数据。

[打开网页版](https://skysunnyqt.github.io/Yueji/) · [下载发行版](https://github.com/SkySunnyqt/Yueji/releases) · [反馈问题](https://github.com/SkySunnyqt/Yueji/issues)

## 开始使用

| 方式 | 使用方法 |
| --- | --- |
| 网页版 | 首次联网打开，等首页加载完成。浏览器支持站点缓存时，可在离线状态下再次打开。 |
| Android | 从发行页下载 `Yueji-1.7.6.apk`，支持 Android 8.0 及以上版本。升级时请保留原应用并覆盖安装。 |
| 本地 HTML | 下载 `Yueji-1.7.6.html` 并用浏览器打开，无需安装开发环境。 |

第一次使用时，可以在「设置 → 数据管理 → 生成示例数据」中体验双人记录和纪念日。选择「清空示例数据」可返回个人记录。点击月历中的日期查看当天记录，使用「快速记录」添加今天的数据。

## 功能

- **月历**展示农历、节日、班次、经期、热量、训练项目和体重。可按需开关各项显示。
- **双人模式**分别保存两人的目标和日常记录，共用训练模板、食物预设和纪念日。切回单人模式会隐藏第二位成员，保留其记录。
- **饮食与训练**支持食物预设、热量目标、力量训练、有氧训练、休息计时和补记。
- **趋势与明细**可按日期查看体重、饮食、训练时长和完成组数。
- **纪念日**支持正数日、倒计时和周年提醒展示。

## 数据与隐私

月迹无需账号，健康记录保存在当前浏览器或 Android 应用的本地存储中。双人模式在同一设备上使用，双方能看到彼此的记录。应用不提供云同步或云备份。

网页版、本地 HTML 和 Android 应用可能使用不同的存储空间。更换浏览器、移动或重命名 HTML、清除站点数据、卸载应用都可能导致原记录无法访问。升级前请保留原环境。反馈问题时请使用示例数据，避免公开真实健康记录。

## 本地开发

推荐使用 Linux 或 WSL、Node.js 24、npm、Python 3 和 Bash。在仓库根目录执行以下命令。

```bash
npm ci
npm test
npm run dev
```

打开 [本地开发页面](http://localhost:3000/)，使用手机竖屏视口调试。页面最大宽度为 540 CSS 像素，宽窗口下居中显示。

### 构建网页和离线 HTML

```bash
bash build.sh web
cp out/assets/index.html Yueji-1.7.6.html
```

脚本运行单元测试、Vite 构建和 `prepare.py`。本地单文件位于 `out/assets/index.html`，GitHub Pages 使用 `docs/index.html` 和同目录的缓存脚本、清单与图标。修改源码后请重新构建，保持两个入口同步。

### 构建 Android 应用

准备 JDK 21、zip、Android SDK Platform 35 和 Build Tools 35.0.0。设置 `ANDROID_HOME` 指向 SDK 目录，在完成 `npm ci` 后执行以下命令。

```bash
bash build.sh
```

输出为 `out/unsigned.apk`。项目直接使用 Android SDK 工具，无需 Gradle。非标准安装路径可以通过 `BUILD_TOOLS` 和 `ANDROID_JAR` 指定。

若需自行签名，将 `KEYSTORE` 设为仓库外的密钥库绝对路径，设置 `KEY_ALIAS` 后运行 `bash sign.sh`，按提示输入口令。使用不同签名构建的 APK 无法直接覆盖已安装的官方版。请勿提交密钥库或口令。

| Android 信息 | v1.7.6 |
| --- | --- |
| 包名 | `app.yueji.calendar` |
| 版本码 | 21 |
| minSdk / targetSdk | 26 / 35 |
| 发布证书 SHA-256 | `436776cc292fbf8e2995d2d8de7b850636fc02d2c19c9ac3777b3222c1184d1c` |

### 测试手机布局

完成 Android 构建后，可用本机 Chromium 运行移动端浏览器测试。按本机安装位置调整 `CHROMIUM`。

```bash
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install playwright==1.62.0
export CHROMIUM=/usr/bin/chromium
bash test-mobile.sh
```

测试脚本从 APK 读取内置 HTML，在模拟手机视口中运行。Android 系统返回、休息提示音与震动、覆盖安装和 iPhone 键盘体验需要在真机上检查。

## 项目结构

| 路径 | 内容 |
| --- | --- |
| `src/` | React 界面、样式、记录存储、计算逻辑和模型测试 |
| `android/` | Android WebView 容器、系统交互和应用资源 |
| `docs/` | GitHub Pages 静态站点 |
| `tests/` | 移动端浏览器回归测试 |
| `build.sh`、`prepare.py`、`sign.sh` | 构建、打包与签名脚本 |

## 许可

本项目使用 [ISC 许可证](LICENSE)。第三方组件的版权与许可见 [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt)。
