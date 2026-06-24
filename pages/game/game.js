const app = getApp()

Page({
  data: {
    cards: [],
    steps: 0,
    timer: 0,
    formattedTime: '00:00',
    isPaused: false,
    gameOver: false,
    isNewRecord: false,
    bestSteps: 0,
    userInfo: null,
    flippedCards: [],
    isChecking: false
  },

  timerInterval: null,

  async onLoad() {
    await this.initGame()
  },

  async onShow() {
    await this.loadUserInfo()
    await this.loadBestScore()
  },

  onUnload() {
    this.stopTimer()
  },

  /**
   * 初始化游戏
   */
  async initGame() {
    await this.loadUserInfo()
    await this.loadBestScore()
    this.startNewGame()
  },

  /**
   * 加载用户信息（从本地缓存）
   */
  async loadUserInfo() {
    try {
      const storedUserInfo = wx.getStorageSync('userInfo')
      if (storedUserInfo) {
        this.setData({
          userInfo: JSON.parse(storedUserInfo)
        })
      }
    } catch (err) {
      console.error('加载用户信息失败:', err)
    }
  },

  /**
   * 加载最佳成绩（仅本地）
   */
  async loadBestScore() {
    try {
      const storedBestSteps = wx.getStorageSync('memoryGameBestSteps')
      this.setData({
        bestSteps: storedBestSteps ? parseInt(storedBestSteps) : 0
      })
    } catch (err) {
      console.error('加载最佳成绩失败:', err)
    }
  },

  /**
   * 开始新游戏
   * 初始化卡牌、步数、时间，启动计时器
   */
  startNewGame() {
    const emojis = ['🐶', '🐱', '🐼', '🐨', '🦁', '🐯', '🐻', '🐵']
    const cards = [...emojis, ...emojis]
      .map((emoji, index) => ({
        id: index,
        emoji: emoji,
        isFlipped: false,
        isMatched: false
      }))
      .sort(() => Math.random() - 0.5)

    this.setData({
      cards: cards,
      steps: 0,
      timer: 0,
      formattedTime: '00:00',
      isPaused: false,
      gameOver: false,
      isNewRecord: false,
      flippedCards: [],
      isChecking: false
    })

    this.startTimer()
  },

  /**
   * 开始计时器
   */
  startTimer() {
    this.stopTimer()
    this.timerInterval = setInterval(() => {
      if (!this.data.isPaused && !this.data.gameOver) {
        const timer = this.data.timer + 1
        const mins = Math.floor(timer / 60).toString().padStart(2, '0')
        const secs = (timer % 60).toString().padStart(2, '0')
        this.setData({
          timer: timer,
          formattedTime: `${mins}:${secs}`
        })
      }
    }, 1000)
  },

  /**
   * 停止计时器
   */
  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval)
      this.timerInterval = null
    }
  },

  /**
   * 翻转卡牌
   */
  flipCard(e) {
    const index = e.currentTarget.dataset.index
    const card = this.data.cards[index]

    if (card.isFlipped || card.isMatched || this.data.isChecking || this.data.isPaused || this.data.gameOver) {
      return
    }

    const newCards = [...this.data.cards]
    newCards[index].isFlipped = true
    const newFlippedCards = [...this.data.flippedCards, index]

    this.setData({
      cards: newCards,
      flippedCards: newFlippedCards
    })

    if (newFlippedCards.length === 2) {
      this.setData({
        steps: this.data.steps + 1
      })
      this.checkMatch()
    }
  },

  /**
   * 检查配对
   */
  checkMatch() {
    this.setData({
      isChecking: true
    })

    const [firstIndex, secondIndex] = this.data.flippedCards
    const firstCard = this.data.cards[firstIndex]
    const secondCard = this.data.cards[secondIndex]

    if (firstCard.emoji === secondCard.emoji) {
      setTimeout(() => {
        const newCards = [...this.data.cards]
        newCards[firstIndex].isMatched = true
        newCards[secondIndex].isMatched = true
        this.setData({
          cards: newCards,
          flippedCards: [],
          isChecking: false
        })
        this.checkWin()
      }, 500)
    } else {
      setTimeout(() => {
        const newCards = [...this.data.cards]
        newCards[firstIndex].isFlipped = false
        newCards[secondIndex].isFlipped = false
        this.setData({
          cards: newCards,
          flippedCards: [],
          isChecking: false
        })
      }, 1000)
    }
  },

  /**
   * 检查胜利
   */
  async checkWin() {
    const matchedCount = this.data.cards.filter(card => card.isMatched).length

    if (matchedCount === this.data.cards.length) {
      this.stopTimer()
      this.setData({
        gameOver: true
      })
      await this.handleGameWin()
    }
  },

  /**
   * 处理游戏胜利
   * 更新最佳成绩、保存游戏记录到本地
   */
  async handleGameWin() {
    const currentSteps = this.data.steps
    let isNewRecord = false

    if (!this.data.bestSteps || currentSteps < this.data.bestSteps) {
      isNewRecord = true
      this.setData({
        bestSteps: currentSteps,
        isNewRecord: isNewRecord
      })
      wx.setStorageSync('memoryGameBestSteps', currentSteps.toString())
    }

    // 保存到本地
    this.saveRecordLocally(isNewRecord)

    // 尝试云端保存（如果云环境已配置）
    try {
      if (app.globalData.openid) {
        await this.saveGameRecordToCloud(isNewRecord)
      }
    } catch (err) {
      console.log('云端保存未执行，记录已保存到本地')
    }
  },

  /**
   * 本地保存游戏记录
   * 保存到 wx.setStorageSync 的 gameRecords 中
   */
  saveRecordLocally(isNewRecord) {
    try {
      const records = wx.getStorageSync('gameRecords') || []
      const newRecord = {
        id: Date.now().toString(),
        score: this.data.steps,
        time: this.data.timer,
        formattedTime: this.data.formattedTime,
        isNewRecord: isNewRecord,
        nickName: this.data.userInfo ? this.data.userInfo.nickName : '匿名玩家',
        createTime: new Date().toISOString()
      }
      records.unshift(newRecord)
      if (records.length > 20) {
        records.pop()
      }
      wx.setStorageSync('gameRecords', records)
      console.log('游戏记录已保存到本地，共', records.length, '条')
    } catch (err) {
      console.error('本地保存游戏记录失败:', err)
    }
  },

  /**
   * 保存游戏记录到云数据库
   */
  async saveGameRecordToCloud(isNewRecord) {
    try {
      const nickName = this.data.userInfo ? this.data.userInfo.nickName : '匿名玩家'
      const result = await app.saveGameRecord({
        score: this.data.steps,
        time: this.data.timer,
        nickName: nickName
      })
      if (result && result.isNewRecord) {
        this.setData({
          isNewRecord: true,
          bestSteps: result.bestScore
        })
        wx.setStorageSync('memoryGameBestSteps', result.bestScore.toString())
      }
    } catch (err) {
      console.error('云端保存失败:', err)
    }
  },

  /**
   * 暂停/继续游戏
   */
  togglePause() {
    if (this.data.gameOver) return
    this.setData({
      isPaused: !this.data.isPaused
    })
  },

  /**
   * 重新开始游戏
   */
  restartGame() {
    this.startNewGame()
  },

  /**
   * 分享成绩
   */
  onShareAppMessage() {
    const nickName = this.data.userInfo ? this.data.userInfo.nickName : '玩家'
    const steps = this.data.steps
    const time = this.data.formattedTime
    return {
      title: `${nickName}在卡牌翻翻乐中用${steps}步完成了挑战，用时${time}！`,
      path: '/pages/index/index'
    }
  },

  /**
   * 分享到朋友圈
   */
  onShareTimeline() {
    const nickName = this.data.userInfo ? this.data.userInfo.nickName : '玩家'
    const steps = this.data.steps
    return {
      title: `${nickName}在卡牌翻翻乐中用${steps}步完成挑战！`,
      path: '/pages/index/index'
    }
  }
})
