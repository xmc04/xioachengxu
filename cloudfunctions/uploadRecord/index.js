const cloud = require('wx-server-sdk')
cloud.init()

const db = cloud.database()

/**
 * uploadRecord 云函数
 * 
 * 功能：保存游戏记录并更新用户最佳成绩
 * 
 * 输入参数：
 * - score: 游戏步数（数字）
 * - time: 游戏耗时（秒，数字）
 * - screenshotFileID: 截图文件ID（字符串，可选）
 * - nickName: 用户昵称（字符串，可选）
 * 
 * 返回数据：
 * {
 *   code: 0,           // 0 表示成功，非0表示失败
 *   message: '',       // 提示信息
 *   data: {
 *     recordId: '',    // 记录ID
 *     isNewRecord: false // 是否为新纪录
 *   }
 * }
 * 
 * 使用场景：游戏胜利后保存记录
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

    if (!event.score || typeof event.score !== 'number') {
      return {
        code: -3,
        message: '参数错误：score必须为数字',
        data: null
      }
    }

    const userInfo = await db.collection('users').where({
      _openid: OPENID
    }).get()

    let isNewRecord = false
    let bestScore = 0

    if (userInfo.data.length > 0) {
      const user = userInfo.data[0]
      bestScore = user.bestScore || 0

      if (!bestScore || event.score < bestScore) {
        isNewRecord = true
        bestScore = event.score
        
        await db.collection('users').doc(user._id).update({
          data: {
            bestScore: bestScore,
            updateTime: db.serverDate()
          }
        })
      }
    }

    const result = await db.collection('gameRecords').add({
      data: {
        _openid: OPENID,
        nickName: event.nickName || '',
        score: event.score,
        time: event.time || 0,
        isNewRecord: isNewRecord,
        screenshotFileID: event.screenshotFileID || '',
        createTime: db.serverDate()
      }
    })

    return {
      code: 0,
      message: '记录保存成功',
      data: {
        recordId: result._id,
        isNewRecord: isNewRecord,
        bestScore: bestScore
      }
    }
  } catch (err) {
    console.error('uploadRecord 云函数执行失败:', err)
    return {
      code: -2,
      message: '服务器错误: ' + err.message,
      data: null
    }
  }
}