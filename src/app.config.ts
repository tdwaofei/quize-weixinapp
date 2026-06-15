export default defineAppConfig({
  pages: [
    'pages/login/index',
    'pages/practice/index',
    'pages/mine/index',
    'pages/exam/index',
    'pages/parent/index',
    'pages/progress/index',
    'pages/ai-generate/index'
  ],
  // 按需注入：只注入当前页需要的组件代码，提升启动速度
  lazyCodeLoading: 'requiredComponents',
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#667eea',
    navigationBarTitleText: '在线练习系统',
    navigationBarTextStyle: 'white'
  },
  tabBar: {
    color: '#86909c',
    selectedColor: '#667eea',
    backgroundColor: '#ffffff',
    borderStyle: 'white',
    list: [
      {
        pagePath: 'pages/login/index',
        text: '登录'
      },
      {
        pagePath: 'pages/practice/index',
        text: '练习'
      },
      {
        pagePath: 'pages/mine/index',
        text: '我的'
      }
    ]
  }
})
