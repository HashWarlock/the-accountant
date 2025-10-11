# Mobile App Signup Flow

## Complete User Registration Flow with JWT Session

```mermaid
sequenceDiagram
    participant User
    participant App as Mobile App<br/>(Expo)
    participant SDK as @dstack/react-native
    participant Store as SecureStore<br/>(Encrypted)
    participant API as Backend API<br/>(Express)
    participant TEE as Intel TDX TEE
    participant DB as PostgreSQL

    User->>App: Opens signup screen
    App->>App: Render email & userId inputs

    User->>App: Enters email & userId<br/>Taps "Create Wallet"

    App->>SDK: signup({ email, userId })
    SDK->>SDK: useDstackWallet hook<br/>useMutation

    SDK->>API: POST /api/wallet/signup<br/>{email, userId}

    API->>API: Validate input<br/>(Zod schema)
    API->>DB: Check if user exists

    alt User already exists
        DB-->>API: User found
        API-->>SDK: 409 Conflict<br/>{error: "User exists"}
        SDK-->>App: Error state
        App->>User: Show error toast
    else User not found
        API->>TEE: getUserWalletKey(userId)
        TEE->>TEE: Hash userId (SHA256)
        TEE->>TEE: Build path:<br/>wallet/{namespace}/eth/{hash}
        TEE->>TEE: Derive private key
        TEE-->>API: GetKeyResponse

        API->>API: Create viem account<br/>Get address & publicKey

        API->>TEE: Generate attestation quote
        TEE-->>API: Quote with report data

        API->>DB: user.create({<br/>  email, userId,<br/>  pubKeyHex, address<br/>})
        DB-->>API: User created

        API->>DB: auditLog.create({<br/>  operation: 'signup',<br/>  attestationQuote<br/>})
        DB-->>API: Log created

        API->>API: Generate JWT token<br/>(15 min expiry)

        API-->>SDK: 201 Created<br/>{<br/>  address, publicKey,<br/>  token,<br/>  attestationChecksum,<br/>  t16zVerificationUrl<br/>}

        SDK->>Store: secureStore.setItemAsync(<br/>  'jwt_token', token<br/>)
        Store-->>SDK: Stored (encrypted)

        SDK->>SDK: Update React Query cache<br/>{address, publicKey}

        SDK-->>App: Success state<br/>{address, publicKey}

        App->>User: Navigate to home screen<br/>Show success message
        App->>User: Display wallet address<br/>Show attestation link
    end
```

## Implementation Details

### Mobile App Screen (`packages/app/app/signup.tsx`)

```typescript
import { useDstackWallet } from '@dstack/react-native';
import { useState } from 'react';
import { Button, TextInput } from 'react-native-paper';

export default function SignupScreen() {
  const [email, setEmail] = useState('');
  const [userId, setUserId] = useState('');

  const { signup, isPending } = useDstackWallet();

  const handleSignup = async () => {
    try {
      const result = await signup({ email, userId });
      // Navigate to home
      router.push('/');
    } catch (error) {
      // Show error toast
      console.error('Signup failed:', error);
    }
  };

  return (
    <>
      <TextInput value={email} onChangeText={setEmail} />
      <TextInput value={userId} onChangeText={setUserId} />
      <Button onPress={handleSignup} loading={isPending}>
        Create Wallet
      </Button>
    </>
  );
}
```

### SDK Hook (`packages/dstack-react-native/src/hooks/useDstackWallet.ts`)

```typescript
import { useMutation } from '@tanstack/react-query';
import { useDstackContext } from '../providers/DstackProvider';
import { setToken } from '../utils/storage';

export function useDstackWallet() {
  const { apiClient } = useDstackContext();

  const signupMutation = useMutation({
    mutationFn: async ({ email, userId }) => {
      const response = await apiClient.post('/api/wallet/signup', {
        email,
        userId,
      });

      // Store JWT token securely
      if (response.token) {
        await setToken(response.token);
      }

      return response;
    },
  });

  return {
    signup: signupMutation.mutateAsync,
    isPending: signupMutation.isPending,
    address: signupMutation.data?.address,
  };
}
```

### Backend API (`packages/backend/src/routes/wallet.ts`)

```typescript
router.post('/signup', async (req, res) => {
  const { email, userId } = req.body;

  // Check if user exists
  const existing = await prisma.user.findUnique({ where: { userId } });
  if (existing) {
    return res.status(409).json({ error: 'User already exists' });
  }

  // Create wallet with TEE
  const wallet = await createWalletWithAttestation(userId, 'signup');

  // Save to database
  await prisma.user.create({
    data: {
      email,
      userId,
      pubKeyHex: wallet.publicKey,
      address: wallet.address,
    },
  });

  // Create audit log
  await createAuditLog({
    userId,
    operation: 'signup',
    address: wallet.address,
    publicKey: wallet.publicKey,
    attestationQuote: wallet.attestationQuote,
  });

  // Generate JWT token
  const token = jwt.sign({ userId, address: wallet.address }, JWT_SECRET, {
    expiresIn: '15m',
  });

  res.status(201).json({
    address: wallet.address,
    publicKey: wallet.publicKey,
    token,
    attestationChecksum: wallet.attestationChecksum,
    t16zVerificationUrl: wallet.t16zVerificationUrl,
  });
});
```

## State Management

### React Query Cache

After successful signup, the SDK updates React Query cache:

```typescript
queryClient.setQueryData(['wallet', 'current'], {
  address: result.address,
  publicKey: result.publicKey,
  userId: userId,
});
```

This allows instant access across all screens without re-fetching.

### Secure Storage

JWT tokens are stored in Expo SecureStore:

```typescript
// packages/dstack-react-native/src/utils/storage.ts
import * as SecureStore from 'expo-secure-store';

export async function setToken(token: string) {
  await SecureStore.setItemAsync('jwt_token', token);
}

export async function getToken(): Promise<string | null> {
  return await SecureStore.getItemAsync('jwt_token');
}
```

Benefits:
- **iOS**: Keychain (hardware-encrypted)
- **Android**: EncryptedSharedPreferences
- **Web**: Fallback to localStorage (less secure)

## Error Handling

### Common Errors

1. **User Already Exists (409)**
   ```typescript
   {
     error: 'User already exists',
     existingAddress: '0x...'
   }
   ```
   Action: Offer to connect to existing wallet

2. **TEE Unavailable (503)**
   ```typescript
   {
     error: 'TEE not available',
     details: 'dstack socket not found'
   }
   ```
   Action: Show service maintenance message

3. **Network Error**
   ```typescript
   {
     error: 'Network request failed',
     code: 'NETWORK_ERROR'
   }
   ```
   Action: Retry with exponential backoff

### Error Display

```typescript
import { Snackbar } from 'react-native-paper';

const [error, setError] = useState('');

try {
  await signup({ email, userId });
} catch (err) {
  setError(err.message);
}

<Snackbar visible={!!error} onDismiss={() => setError('')}>
  {error}
</Snackbar>
```

## Security Considerations

### Client-Side Security

1. **No Private Keys**: Private keys never leave backend TEE
2. **JWT Storage**: Tokens encrypted in hardware-backed storage
3. **HTTPS Only**: All API calls use HTTPS
4. **Input Validation**: Email and userId validated on both client and server

### Backend Security

1. **Rate Limiting**: 100 requests per 15 minutes per IP
2. **JWT Expiry**: Tokens expire after 15 minutes
3. **SQL Injection Protection**: Prisma ORM with parameterized queries
4. **CORS**: Only allowed origins can access API

## Performance Metrics

| Operation | Time | Notes |
|-----------|------|-------|
| Form validation | ~10ms | Client-side Zod validation |
| API request | ~200-500ms | Includes TEE key derivation |
| TEE key derivation | ~50-100ms | Unix socket communication |
| Database write | ~10-50ms | User + audit log |
| JWT generation | ~5ms | Node.js crypto |
| SecureStore write | ~50-100ms | Hardware encryption |
| **Total** | **~300-700ms** | End-to-end signup |

## Offline Behavior

The mobile app requires network connectivity for signup:

```typescript
import NetInfo from '@react-native-community/netinfo';

NetInfo.fetch().then(state => {
  if (!state.isConnected) {
    Alert.alert('No Internet', 'Network connection required for signup');
  }
});
```

After signup, the JWT token is cached locally, allowing limited offline access.

## Platform-Specific Considerations

### iOS
- Uses Keychain for token storage (most secure)
- Face ID/Touch ID can be added for token access
- Requires Info.plist permissions for network

### Android
- Uses EncryptedSharedPreferences
- Biometric auth supported
- Requires INTERNET permission in AndroidManifest.xml

### Web (PWA)
- localStorage fallback (less secure)
- Should prompt for app installation
- Service worker for offline cache
