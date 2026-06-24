# 卡牌翻翻乐 - 微信小程序游戏

一个基于微信小程序云开发的记忆配对小游戏，使用 JavaScript 原生语法开发。

## 🎮 游戏玩法

- 4×4 网格，16 张卡牌（8 对 Emoji）
- 点击卡牌翻转，连续翻开两张配对
- 配对成功保持翻开，失败后自动翻回
- 所有 8 对匹配完成即胜利
- 以翻牌步数作为成绩，步数越少越好

## ✨ 功能特性

### 核心游戏功能
- 🎴 4×4 卡牌翻翻乐游戏
- ⏱️ 游戏计时功能
- 📊 步数统计
- 🏆 历史最佳成绩记录（本地缓存 + 云端同步）
- ⏸️ 游戏暂停/继续功能
- 🔄 重新开始按钮

### 用户系统
- 👤 通过弹窗输入昵称登录
- ☁️ 用户信息保存到云数据库 `users` 集合
- 🏠 首页展示用户头像和昵称

### 云开发功能
- 📸 游戏胜利时自动截图并上传至云存储
- 📊 游戏记录保存到云数据库 `gameRecords` 集合
- 💾 最佳成绩云端同步
- 🖼️ 个人中心展示最近一次游戏截图

### 个人中心
- 📋 用户信息展示（头像、昵称、ID）
- 📊 游戏统计（最佳步数、游戏次数、平均步数）
- 📸 最近一次截图展示
- 📝 游戏记录列表（最近 5 局）
- 📤 分享给好友功能
- 🗑️ 清除本地缓存功能

## 📁 项目结构

```
├── app.js                    # 小程序入口，云开发初始化
├── app.json                  # 页面路由配置
├── app.wxss                  # 全局样式
├── project.config.json       # 项目配置
├── sitemap.json              # 站点地图
├── images/                   # TabBar 图标目录
│   ├── tab-home.png
│   ├── tab-home-active.png
│   ├── tab-game.png
│   ├── tab-game-active.png
│   ├── tab-mine.png
│   └── tab-mine-active.png
├── cloudfunctions/           # 云函数目录
│   ├── getUserInfo/          # 获取/保存用户信息
│   │   ├── index.js
│   │   └── package.json
│   └── uploadRecord/         # 保存游戏记录
│       ├── index.js
│       └── package.json
└── pages/                    # 页面目录
    ├── index/                # 首页
    │   ├── index.wxml
    │   ├── index.wxss
    │   ├── index.js
    │   └── index.json
    ├── game/                 # 游戏页面
    │   ├── game.wxml
    │   ├── game.wxss
    │   ├── game.js
    │   └── game.json
    └── mine/                 # 个人中心
        ├── mine.wxml
        ├── mine.wxss
        ├── mine.js
        └── mine.json
```

## 🚀 快速开始

### 1. 环境要求

- 微信开发者工具
- 微信小程序云开发环境

### 2. 配置云开发环境

1. 在微信开发者工具中打开项目
2. 点击左侧导航栏的「云开发」按钮
3. 创建云开发环境（或使用已有的环境）
4. 获取云开发环境 ID

### 3. 修改配置文件

打开 `app.js` 文件，将第 8 行的 `your-environment-id` 替换为你的云开发环境 ID：

```javascript
wx.cloud.init({
  env: 'your-environment-id',  // 替换为你的云开发环境ID
  traceUser: true
})
```

### 4. 创建云数据库集合

在云开发控制台中创建以下集合：

#### `users` 集合（用户信息）

| 字段名 | 类型 | 说明 |
|--------|------|------|
| _openid | String | 用户唯一标识（自动生成） |
| nickName | String | 用户昵称 |
| avatarUrl | String | 用户头像 URL |
| bestScore | Number | 最佳成绩（最少步数） |
| createTime | Date | 创建时间 |
| updateTime | Date | 更新时间 |

#### `gameRecords` 集合（游戏记录）

| 字段名 | 类型 | 说明 |
|--------|------|------|
| _openid | String | 用户唯一标识 |
| nickName | String | 用户昵称 |
| score | Number | 游戏步数 |
| time | Number | 游戏耗时（秒） |
| isNewRecord | Boolean | 是否为新纪录 |
| screenshotFileID | String | 截图文件 ID |
| createTime | Date | 创建时间 |

### 5. 部署云函数

1. 在微信开发者工具中，右键点击 `cloudfunctions/getUserInfo` 目录
2. 选择「上传并部署：云端安装依赖」
3. 同样的方式部署 `cloudfunctions/uploadRecord` 云函数

### 6. 运行项目

点击微信开发者工具的「预览」或「真机调试」按钮，即可在手机上运行游戏。

## 📝 Git 提交建议

为了更好地管理代码版本，建议按照以下阶段进行 Git 提交：

```bash
# 初始提交
git init
git add .
git commit -m "feat: 初始提交 - 创建卡牌翻翻乐小程序项目框架"

# 核心功能完成
git add .
git commit -m "feat: 核心功能完成 - 实现4×4卡牌翻翻乐游戏逻辑"

# 最终验收功能补充
git add .
git commit -m "feat: 最终验收功能补充 - 添加用户登录、云数据库、个人中心等功能"
```

## 🛠️ 技术栈

- **框架**: 微信小程序原生框架
- **语言**: JavaScript ES6+
- **样式**: WXSS（CSS 3D 翻转）
- **云服务**: 微信小程序云开发
- **数据库**: 云数据库 NoSQL
- **存储**: 云存储

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！