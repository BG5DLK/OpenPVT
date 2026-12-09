# v1.0.0 候选版验证记录

| 实际执行 | 结果 |
|---|---|
| 经典版固定种子属性测试 | 500 个完整会话，28,504 次刺激，6,271 次随机时间戳故障 |
| 短版固定种子属性测试 | 500 个完整会话，13,398 次刺激，2,955 次随机时间戳故障 |
| Chromium 156.0.8078.79、Firefox 144.0.2 | 各完成一个原生键盘、实际时钟短流程；各完成两个协议的虚拟时钟全程、报告和下载；失焦终止检查通过 |
| 独立 Python 复算 | 2 份固定种子 CSV 与 4 份浏览器下载，各核对 11 项指标，共 66 项。按导出起止时间复核有效 RT |
| 发布入口 | 两个 HTML 由同一源码构建，逐字节一致 |

测试覆盖 99/100、354/355、499/500、29999/30000 ms，含无有效数据、等待期按键、超时、未来时间戳、缺失时间戳、跨窗口延迟与模拟帧调度延迟。初次运行发现超时边界同时产生提前反应；修复后重新运行两套协议。独立脚本用 Python 标准库，从试次与事件重建分母、分子、两端平均值和速度。误差容限为绝对 1e-7，另保留 Python 默认相对容限。模拟包内不含真人记录。

## 复现

在仓库根目录执行下列命令。Node 环境支持 findLast，建议 Node 20 或更新版本。浏览器验收需要 Playwright 和配套浏览器。可通过 PLAYWRIGHT_MODULE 与 BROWSER_PATH 指定本机安装位置。

```sh
python build.py
cmp index.html Open_PVT.html
node tests/simulation.cjs
python tests/reference.py samples/*.csv samples/browser/*.csv
npm install --no-save playwright
npx playwright install chromium firefox
node tests/browser.cjs chromium
node tests/browser.cjs firefox
python tests/reference.py browser-output/*.csv
```

属性测试使用会话种子 1–500，并以 seed+90512 生成独立的输入序列。种子 10 的每种协议均留一份样例。浏览器测试使用正式入口和运行时随机种子；重新运行时试次数可变，验收比较协议、结束条件、事件及报告数据。每份验收 CSV 内含该次种子。原始输出见 [属性测试](properties.log)、[Chromium](chromium.log)、[Firefox](firefox-final.log) 和 [复算](reference.log)。

本轮验证涵盖浏览器软件逻辑。全程测试使用虚拟时间推进，真实时钟测试仅覆盖短流程。真实设备延迟、Safari、触屏实机、与 PVT-192 并行测量、真人信效度均待验证。OpenPVT 专项附件在本轮交付环境中未挂载，其逐条符合性留待补验。
