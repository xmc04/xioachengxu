const cloud = require('wx-server-sdk')
cloud.init()

const db = cloud.database()

/**
 * getUserInfo 云函数
 * 
 * 功能：获取或创建用户信息
 * 
 * 输入参数：
 * - nickName (可选): 用户昵称，传入时表示登录操作
 * - avatarUrl (可选): 用户头像URL，传入时表示登录操作
 * 
 * 返回数据：
 * {
 *   code: 0,           // 0 表示成功，非0表示失败
 *   message: '',       // 提示信息
 *   data: {
 *     openid: '',      // 用户openid
 *     nickName: '',    // 用户昵称
 *     avatarUrl: '',   // 用户头像URL
 *     bestScore: 0     // 最佳成绩（最少步数）
 *   }
 * }
 * 
 * 使用场景：
 * 1. 不传参数：仅获取当前用户的openid
 * 2. 传入nickName和avatarUrl：登录并保存/更新用户信息到数据库
 */
exports.main = async (event, context) => {
  try {
    const { OPENID } = cloud.getWXContext()
    
    if (!OPENID) {
      return {
        code: -1,
        message: '获取openid失败',
        data: null
      }
    }

    if (event.nickName && event.avatarUrl) {
      const userInfo = await db.collection('users').where({
        _openid: OPENID
      }).get()

      if (userInfo.data.length > 0) {
        const user = userInfo.data[0]
        await db.collection('users').doc(user._id).update({
          data: {
            nickName: event.nickName,
            avatarUrl: event.avatarUrl,
            updateTime: db.serverDate()
          }
        })
        
        return {
          code: 0,
          message: '用户信息更新成功',
          data: {
            openid: OPENID,
            nickName: event.nickName,
            avatarUrl: event.avatarUrl,
            bestScore: user.bestScore || 0
          }
        }
      } else {
        const result = await db.collection('users').add({
          data: {
            _openid: OPENID,
            nickName: event.nickName,
            avatarUrl: event.avatarUrl,
            bestScore: 0,
            createTime: db.serverDate(),
            updateTime: db.serverDate()
          }
        })
        
        return {
          code: 0,
          message: '用户信息创建成功',
          data: {
            openid: OPENID,
            nickName: event.nickName,
            avatarUrl: event.avatarUrl,
            bestScore: 0
          }
        }
      }
    } else {
      const userInfo = await db.collection('users').where({
        _openid: OPENID
      }).get()

      if (userInfo.data.length > 0) {
        const user = userInfo.data[0]
        return {
          code: 0,
          message: '获取用户信息成功',
          data: {
            openid: OPENID,
            nickName: user.nickName,
            avatarUrl: user.avatarUrl,
            bestScore: user.bestScore || 0
          }
        }
      } else {
        return {
          code: 0,
          message: '用户未登录',
          data: {
            openid: OPENID,
            nickName: '',
            avatarUrl: '',
            bestScore: 0
          }
        }
      }
    }
  } catch (err) {
    console.error('getUserInfo 云函数执行失败:', err)
    return {
      code: -2,
      message: '服务器错误: ' + err.message,
      data: null
    }
  }
}