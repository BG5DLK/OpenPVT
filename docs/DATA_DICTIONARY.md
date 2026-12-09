# CSV 数据字典

文件采用 UTF-8、逗号分隔、双引号转义和 CRLF 换行。浏览器下载带 BOM。时间列均为毫秒。软件计时坐标原点为 performance.timeOrigin。空白数值表示未观测或无法计算。

| record_type | 内容 |
|---|---|
| metadata | 软件及数据版本、会话 ID、浏览器信息、纪元时间原点。模拟文件另记 synthetic |
| config | 协议 ID、时长、等待上下界、抽样步长、阈值、反馈和超时时长、随机种子 |
| session_event | start_ms、stop_ms、终止原因 |
| trial | idx 自 1 起。planned_ms 为计划刺激时刻，onset_ms 为实际软件刺激时刻，end_ms 为反应、超时或中止时刻。rt_ms 与 outcome 表示计分结果 |
| input_event | raw_ms 为原事件时间，event_ms 为单调时钟坐标，handled_ms 为处理时刻，source 为输入方式，outcome 为归属或排除原因 |
| raf_frame | 大于 50 ms 的帧间隔，保留结束时刻 event_ms 与 gap_ms |
| quality | 部分会话、帧间隔异常数、输入时间异常数、临床验证状态 |
| metric | 方法文档所列会话统计，比例取值 0–1，performance_pct 取值 0–100 |

试次结果包括 response、false_start_rt、timeout、timing_conflict、censored。等待期提前按键仅进入输入表。超时按 30000 ms 纳入，时间冲突和截断留空。部分会话可供审计。模拟数据没有受试者信息。
