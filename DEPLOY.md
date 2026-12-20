# 怎么让别人用

## 方式一：只给身边人 / 同一个 WiFi（0 元，最快）

1. 双击 **`start-share.bat`**（不是 `start.bat`）。
2. 窗口里会显示类似 `同一Wi-Fi内的其他人可访问: http://192.168.1.23:8789` 的地址。
3. 让对方连上**和这台电脑相同的 WiFi**，在手机浏览器里打开这个地址即可。
4. 第一次启动 Windows 可能会弹出防火墙提示，勾选“专用网络”并点“允许访问”。

限制：只能同一个 WiFi；电脑必须一直开着；关掉黑色窗口就停了。

如果提示端口 8789 被占用：先关掉之前开着的共享窗口（它用的是 8789，和本机自用的 8787 不冲突）。

## 方式二：发给外地亲友（免费公网链接，Render）

原理：把这套程序放到 Render 的免费云主机上，得到一个 `https://xxx.onrender.com` 的网址，发微信就能打开。

### 需要准备

- 一个 GitHub 账号（https://github.com，免费注册）
- 一个 Render 账号（https://render.com，用 GitHub 账号直接登录即可，免费套餐不用绑卡）
- 你的 DeepSeek Key

### 第 1 步：把代码上传到 GitHub

1. 登录 GitHub，点右上角 **+ → New repository**。
2. 仓库名填 `qazaqsha-ai`，选 **Public**（或 Private 也可以），点 **Create repository**。
3. 进入新仓库，点击 **Add file → Upload files**（或页面上 “uploading an existing file” 链接）。
4. 把 `kazakh-ai` 文件夹里的这些**文件和文件夹**拖进上传区：
   - `server.py`
   - `requirements.txt`
   - `public`（整个文件夹，里面有网页和图标）
   - `tools`（整个文件夹，里面有下载哈萨克语语音模型的脚本）
   - `models`（可选：如果不上传，下面 Build Command 会自动下载模型）
   - 其他文件（`README.md`、`start.bat` 等）可传可不传
5. **不要上传** `deepseekkey.txt` 或 `.env`（Key 不能进代码仓库）。
6. 点下方 **Commit changes**。

### 第 2 步：在 Render 部署

1. 打开 https://render.com，点 **Get Started**，用 GitHub 账号登录并授权。
2. 点 **New + → Web Service**。
3. 找到并选择刚才的 `qazaqsha-ai` 仓库，点 **Connect**。
4. 按下表填写：

   | 项目 | 填什么 |
   |---|---|
   | Name | 随便，比如 `qazaqsha-ai` |
   | Region | 选 **Singapore**（离国内近些） |
   | Runtime / Language | **Python 3** |
   | Build Command | `pip install -r requirements.txt && python tools/get_asr_model.py` |
   | Start Command | `python server.py --no-open` |
   | Instance Type | **Free** |

5. 往下找到 **Environment Variables**（环境变量），添加两条：
   - `DEEPSEEK_API_KEY` = 你的 DeepSeek Key（整串 `sk-...`），点 Add
   - `HOST` = `0.0.0.0`
   （`PORT` 不用填，Render 会自动提供。）
6. 点 **Create Web Service**，等 3–5 分钟，日志出现 `Qazaqsha AI 已启动` 就成功了。
7. 页面上方会出现一个网址，类似 `https://qazaqsha-ai-xxxx.onrender.com`。打开测试一下，能聊天就把这个网址发给别人。

### 注意

- **免费套餐会在没人用 15 分钟后休眠**。别人第一次打开要等约 1 分钟唤醒，之后正常；每月免费运行约 750 小时。
- 修改代码后（在 GitHub 在线编辑并提交），Render 会自动重新部署；改 Key 在 Render 的 **Environment** 页面改。
- **按住说话（语音输入）只在 HTTPS 或本机地址下可用**。Render 给的是 https 网址，手机打开就能用麦克风；电脑本机 `http://127.0.0.1:8787` 也可以；通过局域网 `http://192.168.x.x:8789` 访问时浏览器会禁止麦克风，这是浏览器规定。
- **公开链接谁拿到都能消耗你的 DeepSeek 余额**。只发生日、亲友小范围分享；如果要给很多陌生人用，先告诉我加一个“访问口令”。
- 国内访问 `onrender.com` 的速度视地区、运营商而定，有时会慢；长期服务大量用户需要换成国内云主机并办备案/相关资质。
- 不要把 Key 写进 GitHub 仓库或网页代码。

## 方式三：长期公开运营 / 微信小程序

等真的有人长期用、要公开推广时再做：

- 国内云主机 + 域名 + ICP 备案；
- 公网 AI 服务还要按平台和监管要求补齐资质（小程序 AI 问答类目需要企业主体、算法备案等）；
- 手机 App 需要软著、各应用商店开发者账号等。

这一阶段成本才回到几万到几十万；现在用方式一、方式二就够了。
