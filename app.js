App({
  onLaunch: function () {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
      return
    }
    
    wx.cloud.init({
      env: 'your-environment-id',
      traceUser: true
    })
    
    console.log('云开发初始化完成')
  },

  globalData: {
    userInfo: null,
    openid: '',
    bestSteps: 0
  },

  async getOpenid() {
    try {
      const res = await wx.cloud.callFunction({
        name: 'getUserInfo'
      })
      if (res.result && res.result.data && res.result.data.openid) {
        this.globalData.openid = res.result.data.openid
        return res.result.data.openid
      }
      throw new Error('获取openid失败')
    } catch (err) {
      console.error('getOpenid 失败:', err)
      throw err
    }
  },

  async login(userInfo) {
    try {
      const res = await wx.cloud.callFunction({
        name: 'getUserInfo',
        data: {
          nickName: userInfo.nickName,
          avatarUrl: userInfo.avatarUrl
        }
      })
      
      if (res.result && res.result.code === 0) {
        this.globalData.userInfo = userInfo
        this.globalData.openid = res.result.data.openid
        return res.result.data
      }
      throw new Error(res.result.message || '登录失败')
    } catch (err) {
      console.error('login 失败:', err)
      throw err
    }
  },

  async saveGameRecord(record) {
    try {
      console.log('准备保存游戏记录:', record)
      const res = await wx.cloud.callFunction({
        name: 'uploadRecord',
        data: record
      })
      console.log('云函数返回结果:', res)
      
      if (res.result) {
        if (res.result.code === 0) {
          return res.result.data
        } else {
          throw new Error(res.result.message || '保存记录失败')
        }
      }
      
      // 如果没有 result 但有 data（直接返回的情况）
      if (res.data) {
        return res.data
      }
      
      throw new Error('云函数返回格式错误')
    } catch (err) {
      console.error('saveGameRecord 失败:', err)
      throw err
    }
  }
})