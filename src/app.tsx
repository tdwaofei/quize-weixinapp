import React, { Component } from 'react'
import { AuthProvider } from './store/AuthContext'
import './app.scss'

class App extends Component {
  componentDidMount() {}
  componentDidShow() {}
  componentDidHide() {}

  render() {
    return <AuthProvider>{this.props.children}</AuthProvider>
  }
}

export default App
