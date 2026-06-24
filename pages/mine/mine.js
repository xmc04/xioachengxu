const app = getApp()

Page({
  data: {
    userInfo: null,
    openid: '',
    bestSteps: 0,
    gameRecords: [],
    gameCount: 0,
    avgSteps: 0,
    latestScreenshot: ''
  },

  async onLoad() {
    await this.loadUserData()
  },

  async onShow() {
    await this.loadUserData()
  },

  /**
   * 加载用户数据
   * 优先从本地缓存读取，云端作为补充
   */
  async loadUserData() {
    wx.showLoading({
      title: '加载中...'
    })

    try {
      await this.loadUserInfo()
      await this.loadGameRecords()
    } catch (err) {
      console.error('加载用户数据失败:', err)
    } finally {
      wx.hideLoading()
    }
  },

  /**
   * 加载用户信息（从本地缓存）
   */
  async loadUserInfo() {
    try {
      const storedUserInfo = wx.getStorageSync('userInfo')
      const storedBestSteps = wx.getStorageSync('memoryGameBestSteps')

      if (storedUserInfo) {
        this.setData({
          userInfo: JSON.parse(storedUserInfo),
          bestSteps: storedBestSteps ? parseInt(storedBestSteps) : 0
        })
      } else {
        // 未登录时显示默认信息
        this.setData({
          userInfo: null,
          bestSteps: storedBestSteps ? parseInt(storedBestSteps) : 0
        })
      }
    } catch (err) {
      console.error('加载用户信息失败:', err)
    }
  },

  /**
   * 用户登录
   * 使用弹窗输入昵称，保存到本地缓存
   */
  async login() {
    wx.showModal({
      title: '设置昵称',
      editable: true,
      placeholderText: '请输入您的昵称',
      success: (modalRes) => {
        if (modalRes.confirm && modalRes.content) {
          const nickName = modalRes.content.trim()
          if (!nickName) {
            wx.showToast({
              title: '昵称不能为空',
              icon: 'none'
            })
            return
          }

          const userInfo = {
            nickName: nickName,
            avatarUrl: ''
          }

          this.setData({
            userInfo: userInfo
          })

          wx.setStorageSync('userInfo', JSON.stringify(userInfo))

          wx.showToast({
            title: '登录成功',
            icon: 'success'
          })

          // 重新加载数据
          this.loadGameRecords()
        }
      }
    })
  },

  /**
   * 加载游戏记录
   * 优先从本地存储加载，云端作为补充
   */
  async loadGameRecords() {
    try {
      // 先从本地存储加载
      const localRecords = wx.getStorageSync('gameRecords') || []
      
      if (localRecords.length > 0) {
        this.setData({
          gameRecords: localRecords.slice(0, 5),
          gameCount: localRecords.length
        })

        // 计算平均步数
        const totalSteps = localRecords.reduce((sum, record) => sum + record.score, 0)
        this.setData({
          avgSteps: Math.round(totalSteps / localRecords.length)
        })

        // 获取最近一次截图
        const latestRecord = localRecords[0]
        if (latestRecord.screenshotFileID) {
          this.setData({
            latestScreenshot: latestRecord.screenshotFileID
          })
        } else {
          this.setData({
            latestScreenshot: ''
          })
        }

        console.log('从本地加载了', localRecords.length, '条游戏记录')
        return
      }

      // 本地没有记录，尝试从云端加载
      try {
        const db = wx.cloud.database()
        const openid = wx.getStorageSync('openid') || app.globalData.openid

        if (openid) {
          const res = await db.collection('gameRecords')
            .where({
              _openid: openid
            })
            .orderBy('createTime', 'desc')
            .limit(5)
            .get()

          const records = res.data
          this.setData({
            gameRecords: records,
            gameCount: records.length
          })

          if (records.length > 0) {
            const totalSteps = records.reduce((sum, record) => sum + record.score, 0)
            this.setData({
              avgSteps: Math.round(totalSteps / records.length)
            })

            const latestRecord = records[0]
            if (latestRecord.screenshotFileID) {
              this.setData({
                latestScreenshot: latestRecord.screenshotFileID
              })
            }
          }

          console.log('从云端加载了', records.length, '条游戏记录')
        }
      } catch (cloudErr) {
        console.log('云端加载失败，使用本地数据:', cloudErr)
      }

      // 如果都没有记录
      if (this.data.gameRecords.length === 0) {
        this.setData({
          gameCount: 0,
          avgSteps: 0,
          latestScreenshot: ''
        })
      }
    } catch (err) {
      console.error('加载游戏记录失败:', err)
    }
  },

  /**
   * 格式化时间（秒转分:秒）
   */
  formatTime(seconds) {
    if (!seconds) return '00:00'
    const mins = Math.floor(seconds / 60).toString().padStart(2, '0')
    const secs = (seconds % 60).toString().padStart(2, '0')
    return `${mins}:${secs}`
  },

  /**
   * 格式化日期
   */
  formatDate(date) {
    if (!date) return ''
    
    let d
    if (typeof date === 'object' && date._seconds) {
      d = new Date(date._seconds * 1000)
    } else if (typeof date === 'number') {
      d = new Date(date)
    } else {
      d = new Date(date)
    }

    const month = (d.getMonth() + 1).toString().padStart(2, '0')
    const day = d.getDate().toString().padStart(2, '0')
    const hour = d.getHours().toString().padStart(2, '0')
    const minute = d.getMinutes().toString().padStart(2, '0')
    
    return `${month}-${day} ${hour}:${minute}`
  },

  /**
   * 预览图片
   */
  previewImage() {
    if (this.data.latestScreenshot) {
      wx.previewImage({
        urls: [this.data.latestScreenshot],
        current: this.data.latestScreenshot
      })
    }
  },

  /**
   * 跳转到游戏页面
   */
  goToGame() {
    wx.switchTab({
      url: '/pages/game/game'
    })
  },

  /**
   * 分享给好友
   */
  onShareAppMessage() {
    const nickName = this.data.userInfo ? this.data.userInfo.nickName : '玩家'
    const bestSteps = this.data.bestSteps > 0 ? this.data.bestSteps + '步' : '--'

    return {
      title: `${nickName}在卡牌翻翻乐中的最佳成绩是${bestSteps}，快来挑战！`,
      path: '/pages/index/index'
    }
  },

  /**
   * 清除本地缓存
   */
  clearCache() {
    wx.showModal({
      title: '确认清除',
      content: '确定要清除本地缓存吗？这将清除历史最佳记录和登录信息。',
      success: (res) => {
        if (res.confirm) {
          try {
            wx.removeStorageSync('memoryGameBestSteps')
            wx.removeStorageSync('userInfo')
            wx.removeStorageSync('gameRecords')
            
            this.setData({
              bestSteps: 0,
              userInfo: null,
              gameRecords: [],
              gameCount: 0,
              avgSteps: 0,
              latestScreenshot: ''
            })
            
            wx.showToast({
              title: '缓存已清除',
              icon: 'success'
            })
          } catch (e) {
            console.error('清除缓存失败:', e)
            wx.showToast({
              title: '清除失败',
              icon: 'none'
            })
          }
        }
      }
    })
  }
})
