# Open PVT

Open PVT 在浏览器中呈现一个数字计数器。数字开始变化时，参与者按空格键或点击屏幕，程序记录反应时。可选择经典 10 分钟 PVT 或 3 分钟 PVT-B。短版使用自己的等待间隔和迟缓阈值，两种协议分别出报告。

下载并打开 [Open_PVT.html](Open_PVT.html) 即可施测。成绩页可打印，也可导出含逐次刺激、输入和计时记录的 CSV。分析与导出都在本机完成。刷新或关闭页面会丢失尚未导出的记录。

[方法与原始文献](docs/METHODS.md) · [数据字典](docs/DATA_DICTIONARY.md) · [验证记录](docs/VALIDATION.md) · [模拟数据](samples)

## 从源码构建

使用 Python 3 运行 `python build.py`。生成的 Open_PVT.html 与 index.html 内容相同。源文件位于 src，属性测试、浏览器流程和独立 Python 复算位于 tests。

**AI 使用披露**　本项目的代码、测试与文字由 OpenAI Codex 协助编写。验证记录列出了实际执行的软件测试及其覆盖范围。
