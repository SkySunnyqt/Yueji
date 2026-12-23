# 月迹 · Yueji

Android 离线健康日历，支持单人使用，也可以在同一台手机上并排记录两个人的日常。无需账号，首次打开即可离线使用。

| 月历 | 今日记录 | 数据趋势 |
| :---: | :---: | :---: |
| ![双人月历](docs/calendar.png) | ![今日快捷操作](docs/daily.png) | ![联动趋势图](docs/trends.png) |

截图来自应用内的示例模式。

## 功能

- **月历**　查看农历、周期倒班、纪念日与经期预测。双人模式下可分别开启倒班，点对应成员的记录即可编辑。
- **训练**　共用力量训练模板，记录重量、次数、组间休息。支持有氧计时、补记和自定义项目。返回月历后，点左下角计时气泡可继续训练。
- **体重与饮食**　分别设置目标，记录两位小数的体重、食物预设和即时摄入。
- **趋势**　点击日期联动查看体重、饮食和训练。训练柱高表示时长，实色为力量，斜纹为有氧，柱顶为完成组数。详情支持近 7 天、近 30 天和近 6 个月。

## 快速体验

已有安装包时，在 Android 8.0 或更高版本的手机上安装，保持系统 WebView 可用。首次体验可在设置中生成示例数据。应用将示例与个人记录分开保存。

从源码运行前端需要 Node.js 24、npm 和 Python 3。以下命令在项目根目录执行。

```bash
npm ci
npm run dev
```

打开 http://localhost:3000 并在开发者工具中切换到手机视口。首次安装开发依赖通常需要联网。若只需生成离线 HTML，执行 `bash build.sh web`，打开 `out/assets/index.html`。浏览器与手机应用的记录互相独立。

## 构建 Android

工程使用 React、Vite 单文件构建和 Java WebView。构建脚本直接调用 Android SDK。推荐 Linux x86_64、Bash、zip、JDK 21、Android Platform 35 和 Build Tools 35.0.0。

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
# 已安装 Android SDK 命令行工具时，可用下列命令补齐组件
"$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" "platforms;android-35" "build-tools;35.0.0"
npm ci
bash build.sh
```

脚本运行单元测试并生成 `out/unsigned.apk`。安装前需要签名。默认编译器为 javac，也可设置 `ECJ_JAR` 指向 Eclipse ECJ 3.39.0。自定义 SDK 目录时，分别设置 `BUILD_TOOLS` 和 `ANDROID_JAR`。

### 使用自己的测试密钥

仅在首次创建密钥时运行 keytool，按提示设置口令。将密钥存放在仓库外。

```bash
keytool -genkeypair -keystore "$HOME/yueji-test.jks" -alias yueji-test -keyalg RSA -keysize 3072 -validity 3650
export KEYSTORE="$HOME/yueji-test.jks"
export KEY_ALIAS=yueji-test
bash sign.sh
```

签名产物为 `out/Yueji-版本号.apk`。使用不同密钥签名的构建无法覆盖原版。请使用独立测试设备，避免为解决签名冲突而卸载已有记录的应用。

## 验证与贡献

`npm test` 运行数据模型测试。完整构建后，可用 Playwright 加载本地 APK 中的页面，测试手机布局、训练编辑、双人模式和数据持久化。

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install playwright==1.62.0
export CHROMIUM=/usr/bin/chromium
bash test-mobile.sh
```

将 CHROMIUM 改为本机 Chromium 可执行文件路径。默认测试 out/unsigned.apk，可用 APK 环境变量指定其他可信的本地构建。原生返回、振动、提示音及覆盖安装需另行真机验证。

| 路径 | 开发入口 |
| --- | --- |
| src/main.jsx、src/ui.jsx | 月历、设置、成员与弹层导航 |
| src/records.js、src/model.js | 本地存储、兼容处理与统计计算 |
| src/training.jsx、src/health.jsx | 训练、体重、饮食与倒班 |
| src/Compare.jsx | 趋势概览与详情 |
| android/ | WebView、原生计时提醒、返回手势、清单和资源 |
| tests/ | 手机视口回归测试 |

提交改动时请说明复现步骤和测试结果。界面变更请附使用示例数据的手机截图。请勿在公开 Issue、日志或截图中包含真实健康记录、姓名或签名凭据。

## 隐私与数据

应用未申请联网权限。记录保存在本机 WebView 的 localStorage 中，无云端同步。双人模式下两位成员的数据在同一界面可见。清除应用数据或卸载可能导致记录丢失。修改存储键或 WebView 页面来源前，请验证旧版数据迁移。

经期预测和热量估算仅供参考，不能替代医疗建议。

## 许可

项目采用 [ISC 许可证](LICENSE)。第三方依赖保留各自的许可，见 [第三方声明](THIRD_PARTY_NOTICES.txt)。
