# RugGlow 开发说明

[返回首页](../README.md) · [玩法指南](gameplay.md)

## 构建与模拟

纯 HTML、CSS、经典 JavaScript，无第三方运行依赖。编辑后可运行 node build.cjs 重新生成单文件（约 20 MB，大部分是图片），同时生成网站版 web/（index.html 约 520 KB，图片单独放在 web/art，地址带内容哈希，可长期缓存）。调数值时可运行 node sim.cjs，用模拟玩家量换工具次数、路程和焕新时机，它不进单文件。加上机器：node sim.cjs guided 1 hose,robot,twin。游戏直接运行无需 Node。

## 图鉴与素材

- `core/rugCatalog.js` 是 50 款的名称和故事，编号与 art/rugs 里的图片一致。
- art 目录是全部图片，由 Codex 内置生图工具生成后压成 WebP：rugs（1536 × 1024，清洗用）、thumbs（480 × 320，图鉴和小店用）、tex（台面、墙面、地板、泡沫和泥的贴图）、icons（256 × 256，透明背景；find0 至 find11 是失物，其余按 goods.js 的 id 命名，另有 yarn）。icons 里的前缀：tool 是工具按钮，cur 是拿在手里的俯视工具，guest 是熟客，roll 是地毯卷，nav_ 和 ui_ 是界面图标，leaf 是落叶，wk_ 是挂机小人的部件，cur_twin 是双头水枪的胶条附件，ui_rare 和 ui_legend 是品级徽章。tex 里的 slab1 至 slab3 是硬壳泥，fringe 是流苏（本色，由代码按毯子主色染色）。缺哪张图，代码就退回原来的画法。catwalk 和 cathappy 是小猫的走路和被摸后的动画，各 4 帧横排，每帧 288 像素。
- pack.cjs 把 art 打包成 artData.js，build.cjs 会先自动运行它。只换图片时，用同名文件覆盖再构建即可。图片以 data URL 载入，这样双击打开时画布仍能读取像素。网站版设 ART_FILES，图片按文件路径同源加载，分三级：开局必需的（ART_FIRST 列出，加载屏进度条只算这些，外加台上那块地毯）、其余小图、地毯大图。要用的图会插队；没到之前画布先用缩略图或底色顶上，到了再重画，`<img>` 自己按路径去取。新增开局就要的图时记得加进 ART_FIRST。web/ 只能经 http 打开，不能双击。
- prompts 目录是生图用的提示词和转换脚本（conv.py 把 PNG 压成 art 里的 WebP，cut.py 切小人部件）。处理原始 PNG 需要 Pillow，切分小人还需要 NumPy。游戏使用的 WebP 已在仓库中，无需运行这些脚本。

## 地毯与清洗

- `core/rugRenderer.js` 载入图片并提供 renderRug 和 artIcon。离线版等待全部图片解码，网站版只等待开局素材和当前地毯。
- `core/dirtEngine.js` 用 120 × 80 统计网格和 1200 × 800 离屏纹理合成脏污与织物。显示用的遮罩是 600 × 400（softEdge）：把网格圆滑、打散边缘，只重算有变化的区域，不影响玩法判定；泡沫的气泡边、厚度和刷开后的棕白纹也在这里算。手持工具画在四周留边的 #held 画布上，手动和挂机共用。layout 生成的污渍网格同时决定画面和判定，need 和 act 定义每件工具的规则。
- `core/rugStory.js` 是 50 款的污渍配方、词条和 12 种失物。STORIES 与款式编号顺序一致。

## 音效

- `audio/scrapeSound.js` 是刮泥铲的声音数据（万相 wan2.7-t2v 生成的短片里取的音轨，仓库仅保留选中的音效数据），soundBank.js 解码后播放。
- `audio/soundBank.js` 是其余全部音效，由 qwen4-max 编写：8 段工具持续声、8 × 4 个接触音、20 种一次性音效，除刮泥铲外都用代码算出采样，没有单独的音频文件，也不联网。游戏只用工具声、接触音，以及捡到失物（coin）、摸小猫（purr）、整张洗完（finale）三种一次性音效，其余 17 种留着没用。
- `audio/audioSynth.js` 在后台提前算好音效并播放，各音效的音量在文件开头的 LOOP_LEVEL、CONTACT_LEVEL、EVENT_LEVEL。装了泡沫水管或双头水枪，对应工具的声音也会变。浏览器可能在首次点击或轻触后才允许发声。

## 挂机与界面

- ui/idle.js 是挂机模式。IdleHand 只管走位，不碰页面，node sim.cjs idle 会用它把 50 款各洗一遍并报告用时和漏洗的格子；node sim.cjs idle job（可在后面加 1/5 到 5/5 分段并行跑）用带全部词条的客户毯测「挂机、中途手动、再挂机」能否洗完、找到的东西会不会丢；其余部分管控制条和换毯。每件工具的范围、速度和行距在文件开头。挂机用的 DirtEngine 带 calm 参数：整张都有污渍，中途不自动收尾。
- ui/worker.js 是挂机小人，用身体、双腿、两种头和一张正面图拼成的纸偶，接缝位置写在文件开头。它只跟着 IdleHand 的位置走，不影响清洗结果。每件工具手握的位置由 WORKER_GRIP 决定。
- ui/music.js 是挂机音乐，边放边写：每分钟 58 拍，闷音钢琴、铺底和低音，1.6 kHz 以上几乎没有能量，没有铃声类音色。
- `core/storage.js` 和 `core/achievements.js` 负责存档、抽取、奖励和成就判定。
- ui 目录包含台面背景、工具插画、交互、收藏室，goods.js（商品目录和小店场景）、guests.js（熟客的对话和委托）、shop.js（货架和购买），以及 market.js（货摊和估价）、events.js（狂热、挖宝、小猫、飘字）、debug.js（测试面板）。
- ui/alive.js 是传说款动画（每款的圆心和半径按原图量出，换图后要重新对），ui/letters.js 是失主来信，ui/hall.js 是主题和品相，ui/room.js 是小店里每件东西的动作和台词。污渍反应的名称和提示在 rugStory.js 的 REACT，规则在 dirtEngine.js 的 crack、bleed、surf、melt。
