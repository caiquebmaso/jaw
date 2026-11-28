# Jaw 🦷

> **Aplicativo inteligente para controle de bruxismo de vigília e relaxamento mandibular (Android & iOS).**

O **Jaw** foi criado para resolver uma dor real de quem sofre com apertamento diurno dos dentes (bruxismo de vigília). Ao contrário de apps tradicionais como o "Desencoste", que falham por terem notificações imprevisíveis/bloqueadas pelo sistema, interfaces antigas e excesso de burocracia, o Jaw foca em **fricção zero, confiabilidade técnica absoluta e biofeedback funcional**.

---

## ✨ Principais Diferenciais

### 1. Registro em 1 Toque (Zero Fricção)
- **Ações Rápidas na Notificação**: O alarme toca e você responde direto na tela de bloqueio com botões nativos (`[🦷 Apertando]` e `[✨ Relaxado]`) sem nem precisar abrir o app.
- **Tela Inicial Direta**: Dois botões gigantes e táteis com feedback háptico para registrar em menos de 1 segundo.

### 2. Notificações 100% Locais e Confiáveis
- Não depende de servidor remoto ou conexão com a internet.
- Alarmes locais agendados diretamente no sistema operacional com prioridade máxima (`AlarmManager` no Android e `UNNotificationRequest` no iOS), imunes ao modo de economia de bateria agressivo (*Doze Mode*).

### 3. Tempo Totalmente Personalizável (Incluindo 1 min para testes)
- O usuário define o intervalo entre as notificações:
  - Presets rápidos: `1 min (teste)`, `5 min`, `15 min`, `30 min`, `45 min`, `60 min`.
  - Campo de **Tempo Personalizado** para digitar qualquer valor (ex: 2 min, 10 min, etc.).
- Botão explícito de **Iniciar Monitoramento** e **Pausar Sessão**, com contagem regressiva precisa na tela.

### 4. Guia Rápido de Alívio (15 segundos)
- Ao registrar que estava apertando, o app oferece uma pausa tátil guiada de 15 segundos reforçando a postura fisiológica correta:
  > *1. Língua no palato (céu da boca)*  
  > *2. Dentes afastados (2 a 4 mm de espaço livre)*  
  > *3. Ombros e queixo soltos*

### 5. Relatórios e Insights para o Dentista
- Placar do dia (% dentes desencostados vs apertando).
- Identificação do **horário de pico** (qual período do dia acumula mais tensão).
- Gráfico dos últimos 7 dias.
- **Botão de exportação rápida**: Gera um resumo formatado para enviar ao seu dentista por WhatsApp ou e-mail.

---

## 🚀 Como Rodar no Celular (Android ou iPhone)

Você pode testar o app rodando diretamente no seu celular sem precisar de cabos:

1. Instale o aplicativo **Expo Go** no seu celular:
   - [Android - Google Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent)
   - [iOS - Apple App Store](https://apps.apple.com/app/expo-go/id982107779)
2. No seu computador, abra a pasta do projeto no terminal e execute:
   ```bash
   npm start
   ```
3. Um **QR Code** será exibido no terminal:
   - No **Android**: Abra o app Expo Go e toque em *"Scan QR Code"*.
   - No **iPhone**: Abra a câmera nativa do iOS e aponte para o QR Code.
4. O app será carregado instantaneamente no seu celular!

---

## 📦 Como Gerar o Instalador Nativo (APK Android / IPA iOS)

Para gerar um arquivo `.apk` instalável para Android ou build de produção para iOS usando o EAS (Expo Application Services):

```bash
# 1. Instalar o EAS CLI globalmente (se ainda não tiver)
npm install -g eas-cli

# 2. Fazer login na sua conta Expo gratuita
eas login

# 3. Gerar o APK instalável para Android
eas build -p android --profile preview
```

---

## 🛠️ Tecnologias Utilizadas

- **React Native 0.88** & **Expo SDK 58**
- **TypeScript**
- `expo-notifications` (Notificações locais de alta prioridade e botões interativos)
- `expo-haptics` (Feedback sensorial vibratório)
- `@react-native-async-storage/async-storage` (Persistência local e segura de dados)
- `react-native-svg` & `@expo/vector-icons`

---

## 📄 Licença
Projeto privado e pessoal.
