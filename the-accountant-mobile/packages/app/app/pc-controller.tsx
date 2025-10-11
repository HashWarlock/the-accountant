import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import {
  Text,
  TextInput,
  Button,
  IconButton,
  Chip,
  Divider,
  useTheme,
  ActivityIndicator,
  Card,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDstackWallet } from '@dstack/react-native';
import BottomSheet, { BottomSheetView, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import { MobileTerminal, MobileTerminalHandle } from '../components/MobileTerminal';

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  toolCalls?: ToolCall[];
  attestationUrl?: string;
  attestationData?: any;
  model?: string;
  signatureData?: any;
}

interface ToolCall {
  tool: string;
  params: any;
  result?: any;
  error?: string;
}

const QUICK_COMMANDS = [
  { label: 'pwd', command: 'pwd', icon: '📁' },
  { label: 'ls', command: 'ls -la', icon: '📋' },
  { label: 'git status', command: 'git status', icon: '🌿' },
  { label: 'git diff', command: 'git diff', icon: '🔍' },
  { label: 'ps aux', command: 'ps aux | head -20', icon: '⚡' },
  { label: 'clear', command: 'clear', icon: '🧹' },
];

const AI_MODELS = {
  redpill: [
    { value: 'phala/deepseek-chat-v3-0324', label: 'DeepSeek Chat v3' },
    { value: 'phala/gpt-oss-120b', label: 'GPT-OSS 120B' },
    { value: 'phala/qwen2.5-vl-72b-instruct', label: 'Qwen2.5 VL 72B' },
  ],
  anthropic: [
    { value: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet' },
    { value: 'claude-3-7-sonnet-20250219', label: 'Claude 3.7 Sonnet' },
  ],
};

export default function PCControllerScreen() {
  const theme = useTheme();
  const { sessionToken } = useDstackWallet();
  const bottomSheetRef = useRef<BottomSheet>(null);
  const terminalRef = useRef<MobileTerminalHandle>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  // State
  const [activeTab, setActiveTab] = useState<'chat' | 'terminal'>('chat');
  const [pcUrl, setPcUrl] = useState(
    process.env.EXPO_PUBLIC_PC_URL || 'http://localhost:8000'
  );
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [aiProvider, setAiProvider] = useState<'redpill' | 'anthropic'>('redpill');
  const [aiModel, setAiModel] = useState('phala/deepseek-chat-v3-0324');
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [expandedMessage, setExpandedMessage] = useState<number | null>(null);

  // Bottom sheet snap points
  const snapPoints = useMemo(() => ['25%', '50%', '85%'], []);

  const handleSettingsPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    bottomSheetRef.current?.expand();
  }, []);

  const handleTabChange = (tab: 'chat' | 'terminal') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveTab(tab);
  };

  const handleQuickCommand = (command: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (terminalRef.current) {
      terminalRef.current.sendCommand(command);
    }
    setActiveTab('terminal');
  };

  const handleSendMessage = async () => {
    if (!input.trim() || loading) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const userMessage: Message = {
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const apiEndpoint = process.env.EXPO_PUBLIC_API_ENDPOINT || 'http://localhost:4000';
      const response = await fetch(`${apiEndpoint}/api/pc/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(sessionToken && { Authorization: `Bearer ${sessionToken}` }),
        },
        body: JSON.stringify({
          message: input,
          pcUrl,
          username,
          password,
          aiProvider,
          aiModel,
          history: messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response');
      }

      const data = await response.json();

      const assistantMessage: Message = {
        role: 'assistant',
        content: data.response,
        timestamp: new Date(),
        toolCalls: data.toolCalls,
        attestationUrl: data.attestationUrl,
        attestationData: data.attestationData,
        model: aiModel,
        signatureData: data.signatureData,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Auto-scroll to bottom
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error) {
      const errorMessage: Message = {
        role: 'system',
        content: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const handleRunCodeSnippet = (code: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setActiveTab('terminal');
    setTimeout(() => {
      if (terminalRef.current) {
        terminalRef.current.sendCommand(code);
      }
    }, 300);
  };

  const extractCodeBlocks = (content: string) => {
    const codeBlockRegex = /```(?:bash|sh|shell)?\n([\s\S]*?)```/g;
    const blocks: string[] = [];
    let match;

    while ((match = codeBlockRegex.exec(content)) !== null) {
      blocks.push(match[1].trim());
    }

    return blocks;
  };

  const toggleMessageExpand = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setExpandedMessage(expandedMessage === index ? null : index);
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['top']}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.headerContent}>
            <View>
              <Text variant="titleLarge" style={{ color: theme.colors.primary }}>
                Vibe Coding
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                AI + Terminal
              </Text>
            </View>
            <IconButton
              icon="cog"
              iconColor={theme.colors.primary}
              size={24}
              onPress={handleSettingsPress}
              style={styles.settingsButton}
            />
          </View>

          {/* Tab Selector */}
          <View style={styles.tabContainer}>
            <Button
              mode={activeTab === 'chat' ? 'contained' : 'outlined'}
              onPress={() => handleTabChange('chat')}
              style={styles.tabButton}
              compact
            >
              💬 Chat
            </Button>
            <Button
              mode={activeTab === 'terminal' ? 'contained' : 'outlined'}
              onPress={() => handleTabChange('terminal')}
              style={styles.tabButton}
              icon="console"
              compact
            >
              Terminal
            </Button>
          </View>
        </View>

        {/* Content Area */}
        {activeTab === 'chat' ? (
          <KeyboardAvoidingView
            style={styles.chatContainer}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
          >
            {/* Messages */}
            <ScrollView
              ref={scrollViewRef}
              style={styles.messagesContainer}
              contentContainerStyle={styles.messagesContent}
              keyboardShouldPersistTaps="handled"
            >
              {messages.length === 0 && (
                <View style={styles.emptyState}>
                  <Text variant="titleMedium" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 8 }}>
                    Start Vibe Coding
                  </Text>
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceDisabled, textAlign: 'center', marginBottom: 24 }}>
                    Ask me anything about your code, run commands, or get help debugging.
                  </Text>
                  <Pressable
                    onPress={() => setInput("What's in the current directory?")}
                    style={[styles.suggestionButton, { backgroundColor: theme.colors.surfaceVariant }]}
                  >
                    <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }}>
                      What's in the current directory?
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setInput('Show me recent git commits')}
                    style={[styles.suggestionButton, { backgroundColor: theme.colors.surfaceVariant }]}
                  >
                    <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }}>
                      Show me recent git commits
                    </Text>
                  </Pressable>
                </View>
              )}

              {messages.map((message, index) => (
                <View key={index} style={styles.messageWrapper}>
                  {message.role === 'user' && (
                    <View style={[styles.userMessage, { backgroundColor: theme.colors.primary }]}>
                      <Text variant="bodyMedium" style={{ color: theme.colors.onPrimary }}>
                        {message.content}
                      </Text>
                    </View>
                  )}

                  {message.role === 'assistant' && (
                    <View style={styles.assistantMessageContainer}>
                      {/* Trust Badge */}
                      {message.attestationUrl && (
                        <View style={styles.trustBadge}>
                          <Chip
                            icon="shield-check"
                            mode="flat"
                            compact
                            style={{ backgroundColor: 'rgba(74, 222, 128, 0.1)' }}
                            textStyle={{ color: '#4ade80', fontSize: 11, fontWeight: 'bold' }}
                          >
                            Verified
                          </Chip>
                          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceDisabled, fontSize: 10 }}>
                            {message.model?.split('/')[1]?.replace(/-/g, ' ') || 'AI'}
                          </Text>
                        </View>
                      )}

                      {/* Message Bubble */}
                      <Card style={[styles.assistantMessage, { backgroundColor: theme.colors.surfaceVariant }]}>
                        <Card.Content>
                          <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }}>
                            {message.content}
                          </Text>

                          {/* Code Snippets */}
                          {extractCodeBlocks(message.content).map((code, i) => (
                            <View key={i} style={styles.codeActions}>
                              <Button
                                mode="contained"
                                onPress={() => handleRunCodeSnippet(code)}
                                icon="play"
                                compact
                                style={{ marginRight: 8 }}
                              >
                                Run
                              </Button>
                              <Button
                                mode="outlined"
                                onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
                                icon="content-copy"
                                compact
                              >
                                Copy
                              </Button>
                            </View>
                          ))}
                        </Card.Content>
                      </Card>

                      {/* Tool Calls */}
                      {message.toolCalls && message.toolCalls.length > 0 && (
                        <Pressable onPress={() => toggleMessageExpand(index)}>
                          <Card style={[styles.toolCallsCard, { backgroundColor: theme.colors.surface }]}>
                            <Card.Content style={styles.toolCallsHeader}>
                              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                                ⚡ Tool Results ({message.toolCalls.length})
                              </Text>
                              <IconButton
                                icon={expandedMessage === index ? 'chevron-up' : 'chevron-down'}
                                size={16}
                                iconColor={theme.colors.onSurfaceVariant}
                              />
                            </Card.Content>
                          </Card>
                        </Pressable>
                      )}

                      {expandedMessage === index && message.toolCalls && (
                        <View style={[styles.toolCallsContent, { backgroundColor: theme.colors.surface }]}>
                          {message.toolCalls.map((call, i) => (
                            <View key={i} style={styles.toolCallItem}>
                              <Text variant="bodySmall" style={{ color: theme.colors.primary, fontFamily: 'monospace' }}>
                                {call.tool}
                              </Text>
                              <Text variant="bodySmall" style={{ color: theme.colors.onSurface, fontFamily: 'monospace', marginTop: 4 }}>
                                {typeof call.result === 'object' && call.result?.data?.output
                                  ? call.result.data.output.substring(0, 200)
                                  : JSON.stringify(call.result, null, 2).substring(0, 200)}
                              </Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                  )}

                  {message.role === 'system' && (
                    <View style={[styles.systemMessage, { backgroundColor: theme.colors.errorContainer }]}>
                      <Text variant="bodySmall" style={{ color: theme.colors.onErrorContainer }}>
                        {message.content}
                      </Text>
                    </View>
                  )}
                </View>
              ))}
            </ScrollView>

            {/* Input */}
            <View style={[styles.inputContainer, { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.outline }]}>
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder="Ask anything..."
                placeholderTextColor={theme.colors.onSurfaceDisabled}
                style={styles.input}
                multiline
                maxLength={1000}
                mode="outlined"
                disabled={loading}
                right={
                  <TextInput.Icon
                    icon={loading ? () => <ActivityIndicator size={20} /> : 'send'}
                    onPress={handleSendMessage}
                    disabled={loading || !input.trim()}
                  />
                }
              />
            </View>
          </KeyboardAvoidingView>
        ) : (
          <View style={styles.terminalTab}>
            {/* Quick Commands */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={[styles.quickCommands, { backgroundColor: theme.colors.surfaceVariant }]}
              contentContainerStyle={styles.quickCommandsContent}
            >
              {QUICK_COMMANDS.map((cmd) => (
                <Chip
                  key={cmd.command}
                  onPress={() => handleQuickCommand(cmd.command)}
                  style={styles.quickCommandChip}
                  mode="flat"
                  compact
                >
                  {cmd.icon} {cmd.label}
                </Chip>
              ))}
            </ScrollView>

            {/* Terminal */}
            <MobileTerminal ref={terminalRef} baseUrl={pcUrl} />
          </View>
        )}

        {/* Settings Bottom Sheet */}
        <BottomSheet
          ref={bottomSheetRef}
          index={-1}
          snapPoints={snapPoints}
          enablePanDownToClose
          backgroundStyle={{ backgroundColor: theme.colors.surface }}
          handleIndicatorStyle={{ backgroundColor: theme.colors.onSurfaceVariant }}
        >
          <BottomSheetScrollView contentContainerStyle={styles.bottomSheetContent}>
            <Text variant="titleLarge" style={{ color: theme.colors.onSurface, marginBottom: 16 }}>
              Settings
            </Text>

            <Divider style={{ marginBottom: 16 }} />

            {/* AI Provider */}
            <Text variant="labelLarge" style={{ color: theme.colors.onSurface, marginBottom: 8 }}>
              AI Provider
            </Text>
            <View style={styles.settingRow}>
              <Button
                mode={aiProvider === 'redpill' ? 'contained' : 'outlined'}
                onPress={() => {
                  setAiProvider('redpill');
                  setAiModel('phala/deepseek-chat-v3-0324');
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                style={styles.providerButton}
                icon="shield-check"
              >
                Redpill (TEE)
              </Button>
              <Button
                mode={aiProvider === 'anthropic' ? 'contained' : 'outlined'}
                onPress={() => {
                  setAiProvider('anthropic');
                  setAiModel('claude-3-5-sonnet-20241022');
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                style={styles.providerButton}
              >
                Anthropic
              </Button>
            </View>

            {/* Model Selection */}
            <Text variant="labelLarge" style={{ color: theme.colors.onSurface, marginTop: 16, marginBottom: 8 }}>
              Model
            </Text>
            {AI_MODELS[aiProvider].map((model) => (
              <Chip
                key={model.value}
                selected={aiModel === model.value}
                onPress={() => {
                  setAiModel(model.value);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                style={styles.modelChip}
                mode="outlined"
              >
                {model.label}
              </Chip>
            ))}

            {/* PC URL */}
            <Text variant="labelLarge" style={{ color: theme.colors.onSurface, marginTop: 16, marginBottom: 8 }}>
              PC URL
            </Text>
            <TextInput
              value={pcUrl}
              onChangeText={setPcUrl}
              placeholder="https://sandbox-url.phala.network"
              mode="outlined"
              style={styles.settingInput}
            />

            {/* Credentials */}
            <Text variant="labelLarge" style={{ color: theme.colors.onSurface, marginTop: 16, marginBottom: 8 }}>
              Credentials
            </Text>
            <View style={styles.credentialsRow}>
              <TextInput
                value={username}
                onChangeText={setUsername}
                placeholder="Username"
                mode="outlined"
                style={[styles.settingInput, { flex: 1, marginRight: 8 }]}
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                secureTextEntry
                mode="outlined"
                style={[styles.settingInput, { flex: 1 }]}
              />
            </View>

            <Button
              mode="contained"
              onPress={() => {
                bottomSheetRef.current?.close();
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              }}
              style={{ marginTop: 24 }}
            >
              Save Settings
            </Button>
          </BottomSheetScrollView>
        </BottomSheet>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  settingsButton: {
    margin: 0,
  },
  tabContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  tabButton: {
    flex: 1,
  },
  chatContainer: {
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
    gap: 16,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 48,
  },
  suggestionButton: {
    width: '100%',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  messageWrapper: {
    marginBottom: 16,
  },
  userMessage: {
    alignSelf: 'flex-end',
    maxWidth: '85%',
    padding: 12,
    borderRadius: 16,
    borderTopRightRadius: 4,
  },
  assistantMessageContainer: {
    alignSelf: 'flex-start',
    maxWidth: '90%',
    gap: 8,
  },
  trustBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  assistantMessage: {
    borderRadius: 16,
    borderTopLeftRadius: 4,
  },
  codeActions: {
    flexDirection: 'row',
    marginTop: 12,
  },
  toolCallsCard: {
    borderRadius: 8,
  },
  toolCallsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 0,
  },
  toolCallsContent: {
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  toolCallItem: {
    padding: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  systemMessage: {
    alignSelf: 'center',
    maxWidth: '90%',
    padding: 12,
    borderRadius: 8,
  },
  inputContainer: {
    padding: 12,
    borderTopWidth: 1,
  },
  input: {
    maxHeight: 120,
  },
  terminalTab: {
    flex: 1,
  },
  quickCommands: {
    maxHeight: 50,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  quickCommandsContent: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  quickCommandChip: {
    marginRight: 8,
  },
  bottomSheetContent: {
    padding: 24,
  },
  settingRow: {
    flexDirection: 'row',
    gap: 8,
  },
  providerButton: {
    flex: 1,
  },
  modelChip: {
    marginBottom: 8,
    alignSelf: 'flex-start',
  },
  settingInput: {
    marginBottom: 8,
  },
  credentialsRow: {
    flexDirection: 'row',
  },
});
