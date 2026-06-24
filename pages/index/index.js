const app = getApp()

Page({
  data: {
    userInfo: null,
    openid: '',
    bestSteps: 0,
    isLoading: false
  },

  async onLoad() {
    await this.loadUserData()
  },

  async onShow() {
    await this.loadUserData()
  },

  /**
   * 加载用户数据
   * 从本地缓存读取用户信息和最佳成绩
   */
  async loadUserData() {
    wx.showLoading({
      title: '加载中...'
    })

    try {
      const storedUserInfo = wx.getStorageSync('userInfo')
      const storedBestSteps = wx.getStorageSync('memoryGameBestSteps')

      if (storedUserInfo) {
        this.setData({
          userInfo: JSON.parse(storedUserInfo),
          bestSteps: storedBestSteps ? parseInt(storedBestSteps) : 0
        })
      } else {
        this.setData({
          bestSteps: storedBestSteps ? parseInt(storedBestSteps) : 0
        })
      }

      // 尝试从云端同步（如果云环境已配置）
      try {
        const storedOpenid = wx.getStorageSync('openid')
        if (storedOpenid) {
          this.setData({
            openid: storedOpenid
          })
          await this.syncBestScoreFromCloud(storedOpenid)
        }
      } catch (err) {
        console.log('云端同步未执行，使用本地数据')
      }
    } catch (err) {
      console.error('加载用户数据失败:', err)
    } finally {
      wx.hideLoading()
    }
  },

  /**
   * 用户登录
   * 使用弹窗输入昵称，保存到本地缓存
   */
  async login() {
    if (this.data.isLoading) return

    this.setData({
      isLoading: true
    })

    wx.showModal({
      title: '设置昵称',
      editable: true,
      placeholderText: '请输入您的昵称',
      success: async (modalRes) => {
        if (modalRes.confirm && modalRes.content) {
          const nickName = modalRes.content.trim()
          if (!nickName) {
            wx.showToast({
              title: '昵称不能为空',
              icon: 'none'
            })
            this.setData({ isLoading: false })
            return
          }

          try {
            const userInfo = {
              nickName: nickName,
              avatarUrl: ''
            }

            this.setData({
              userInfo: userInfo,
              bestSteps: wx.getStorageSync('memoryGameBestSteps') ? parseInt(wx.getStorageSync('memoryGameBestSteps')) : 0
            })

            wx.setStorageSync('userInfo', JSON.stringify(userInfo))

            wx.showToast({
              title: '登录成功',
              icon: 'success'
            })
          } catch (err) {
            console.error('保存用户信息失败:', err)
            wx.showToast({
              title: '登录失败',
              icon: 'none'
            })
          }
        }
        this.setData({ isLoading: false })
      },
      fail: () => {
        this.setData({ isLoading: false })
      }
    })
  },

  /**
   * 从云端同步最佳成绩
   */
  async syncBestScoreFromCloud(openid) {
    try {
      const db = wx.cloud.database()
      const res = await db.collection('users').where({
        _openid: openid
      }).get()

      if (res.data.length > 0 && res.data[0].bestScore > 0) {
        const cloudBest = res.data[0].bestScore
        const localBest = this.data.bestSteps

        if (!localBest || cloudBest < localBest) {
          this.setData({
            bestSteps: cloudBest
          })
          wx.setStorageSync('memoryGameBestSteps', cloudBest.toString())
        }
      }
    } catch (err) {
      console.log('从云端同步最佳成绩失败:', err)
    }
  },

  /**
   * 开始游戏
   * 跳转到游戏页面
   */
  startGame() {
    wx.switchTab({
      url: '/pages/game/game'
    })
  }
})
