import React, { useRef, useState, useImperativeHandle, forwardRef } from 'react';
import { View, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { Text, Button, TextInput, useTheme } from 'react-native-paper';
import WebView from 'react-native-webview';
import * as Haptics from 'expo-haptics';

export interface MobileTerminalHandle {
  sendCommand: (command: string) => void;
  isConnected: () => boolean;
  connect: () => void;
  disconnect: () => void;
}

interface MobileTerminalProps {
  baseUrl?: string;
}

export const MobileTerminal = forwardRef<MobileTerminalHandle, MobileTerminalProps>(
  ({ baseUrl: initialBaseUrl }, ref) => {
    const theme = useTheme();
    const webViewRef = useRef<WebView>(null);
    const [connected, setConnected] = useState(false);
    const [loading, setLoading] = useState(false);
    const [baseUrl, setBaseUrl] = useState(
      initialBaseUrl || process.env.EXPO_PUBLIC_PC_URL || 'http://localhost:8000'
    );
    const wsUrlRef = useRef<string>('');

    useImperativeHandle(ref, () => ({
      sendCommand: (command: string) => {
        if (connected && webViewRef.current) {
          const jsCode = `
            if (window.terminal && window.ws && window.ws.readyState === WebSocket.OPEN) {
              window.ws.send(JSON.stringify({
                type: 'input',
                data: '${command.replace(/'/g, "\\'")}\\n'
              }));
            }
          `;
          webViewRef.current.injectJavaScript(jsCode);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
      },
      isConnected: () => connected,
      connect: () => handleConnect(),
      disconnect: () => handleDisconnect(),
    }));

    const handleConnect = () => {
      if (!baseUrl.trim()) return;

      setLoading(true);
      const wsUrl = baseUrl.replace(/^https:/, 'wss:').replace(/^http:/, 'ws:');
      wsUrlRef.current = `${wsUrl}/v1/shell/ws`;

      // Inject JavaScript to connect terminal
      if (webViewRef.current) {
        webViewRef.current.injectJavaScript(`
          if (window.connectTerminal) {
            window.connectTerminal('${wsUrlRef.current}');
          }
        `);
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    };

    const handleDisconnect = () => {
      if (webViewRef.current) {
        webViewRef.current.injectJavaScript(`
          if (window.disconnectTerminal) {
            window.disconnectTerminal();
          }
        `);
      }
      setConnected(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    };

    const handleMessage = (event: any) => {
      const data = JSON.parse(event.nativeEvent.data);

      if (data.type === 'connected') {
        setConnected(true);
        setLoading(false);
      } else if (data.type === 'disconnected') {
        setConnected(false);
        setLoading(false);
      } else if (data.type === 'error') {
        setConnected(false);
        setLoading(false);
      }
    };

    // HTML content with xterm.js embedded
    const terminalHTML = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/xterm@5.3.0/css/xterm.css" />
  <script src="https://cdn.jsdelivr.net/npm/xterm@5.3.0/lib/xterm.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/xterm-addon-fit@0.8.0/lib/xterm-addon-fit.js"></script>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body, html {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background-color: #1e1e1e;
    }
    #terminal {
      width: 100%;
      height: 100%;
      padding: 8px;
    }
    .xterm {
      height: 100%;
      font-size: 13px;
    }
    .xterm-viewport {
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
    }
  </style>
</head>
<body>
  <div id="terminal"></div>
  <script>
    const term = new Terminal({
      cursorBlink: true,
      fontSize: 13,
      fontFamily: 'Menlo, Monaco, "Courier New", monospace',
      theme: {
        background: '#1e1e1e',
        foreground: '#ffffff',
        cursor: '#ffffff',
        selection: '#ffffff40',
        black: '#000000',
        red: '#e06c75',
        green: '#98c379',
        yellow: '#d19a66',
        blue: '#61afef',
        magenta: '#c678dd',
        cyan: '#56b6c2',
        white: '#abb2bf',
        brightBlack: '#5c6370',
        brightRed: '#e06c75',
        brightGreen: '#98c379',
        brightYellow: '#d19a66',
        brightBlue: '#61afef',
        brightMagenta: '#c678dd',
        brightCyan: '#56b6c2',
        brightWhite: '#ffffff'
      },
    });

    const fitAddon = new FitAddon.FitAddon();
    term.loadAddon(fitAddon);
    term.open(document.getElementById('terminal'));
    fitAddon.fit();

    let ws = null;
    window.terminal = term;
    window.ws = null;

    window.connectTerminal = function(wsUrl) {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close();
      }

      term.write('\\r\\n*** Connecting to ' + wsUrl + ' ***\\r\\n');

      ws = new WebSocket(wsUrl);
      window.ws = ws;

      ws.onopen = function() {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'connected' }));
        term.write('\\r\\n*** Connected ***\\r\\n\\r\\n');
      };

      ws.onmessage = function(event) {
        try {
          const message = JSON.parse(event.data);
          if (message.type === 'output') {
            term.write(message.data);
          }
        } catch (error) {
          console.error('Error parsing message:', error);
        }
      };

      ws.onerror = function(error) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'error', error: error.message }));
        term.write('\\r\\n*** Connection Error ***\\r\\n');
      };

      ws.onclose = function() {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'disconnected' }));
        term.write('\\r\\n*** Disconnected ***\\r\\n');
        window.ws = null;
      };
    };

    window.disconnectTerminal = function() {
      if (ws) {
        ws.close();
        ws = null;
        window.ws = null;
      }
    };

    term.onData(function(data) {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'input', data: data }));
      }
    });

    term.onResize(function({ cols, rows }) {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'resize', data: { cols, rows } }));
      }
    });

    window.addEventListener('resize', function() {
      fitAddon.fit();
    });

    setTimeout(() => fitAddon.fit(), 100);
  </script>
</body>
</html>
    `;

    return (
      <View style={styles.container}>
        {/* Connection Bar */}
        <View style={[styles.connectionBar, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.connectionInfo}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: connected ? '#4ade80' : '#f87171' },
              ]}
            />
            <TextInput
              value={baseUrl}
              onChangeText={setBaseUrl}
              placeholder="https://sandbox-url.phala.network"
              placeholderTextColor={theme.colors.onSurfaceDisabled}
              style={[styles.urlInput, { color: theme.colors.onSurface }]}
              editable={!connected}
              dense
              mode="flat"
              underlineColor="transparent"
              activeUnderlineColor="transparent"
            />
          </View>
          <Button
            mode="contained"
            onPress={connected ? handleDisconnect : handleConnect}
            disabled={!baseUrl.trim() || loading}
            compact
            style={styles.connectButton}
          >
            {loading ? 'Connecting...' : connected ? 'Disconnect' : 'Connect'}
          </Button>
        </View>

        {/* Terminal WebView */}
        <View style={styles.terminalContainer}>
          {loading && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={{ color: theme.colors.onSurface, marginTop: 12 }}>
                Connecting to terminal...
              </Text>
            </View>
          )}
          <WebView
            ref={webViewRef}
            source={{ html: terminalHTML }}
            onMessage={handleMessage}
            style={styles.webview}
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            javaScriptEnabled
            domStorageEnabled
            scrollEnabled={false}
            bounces={false}
            overScrollMode="never"
          />
        </View>
      </View>
    );
  }
);

MobileTerminal.displayName = 'MobileTerminal';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1e1e1e',
  },
  connectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  connectionInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  urlInput: {
    flex: 1,
    fontSize: 12,
    height: 36,
    backgroundColor: 'transparent',
  },
  connectButton: {
    height: 36,
  },
  terminalContainer: {
    flex: 1,
    position: 'relative',
  },
  webview: {
    flex: 1,
    backgroundColor: '#1e1e1e',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
});
