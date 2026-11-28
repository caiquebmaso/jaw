# Jaw 🦷

> **Plataforma completa para controle de bruxismo de vigília, biofeedback e fisioterapia mandibular (Android & iOS).**

Inspirado no padrão clínico mundial do **BruxApp**, na experiência de recuperação do **Oura Ring** e nos protocolos de fisioterapia do **JawBuddy**, o **Jaw** resolve as falhas dos aplicativos tradicionais com uma arquitetura coesa e guiada.

---

## ✨ Arquitetura & Funcionalidades

### 1. Fluxo Guiado (Onboarding ➔ Painel Vivo)
- **Configuração Inicial Guiada**: Na primeira abertura, o usuário define sua frequência e o modo de variação inteligente (±20% para evitar habituação cerebral).
- **Painel Vivo Direto**: Após configurado, o app abre direto no acompanhamento em curso, sem repetir telas de setup.

### 2. Classificação Clínica em 3 Estados + Contexto (Padrão BruxApp)
- **Dentes Afastados (Relaxado)**: Postura fisiológica ideal (espaço livre de 2–4mm, língua no palato).
- **Encostado Leve**: Contato dentário passivo sem força excessiva (identifica fadiga silenciosa).
- **Apertando Forte**: Contração ativa do masseter.
- **Gatilhos de Contexto**: Registro em 1 toque do que causou tensão (*Foco/Trabalho, Estresse/Reunião, Trânsito, Celular*).

### 3. Jaw Score (0 a 100) & Sessões Isoladas
- Anel de progresso SVG calculado dinamicamente ponderando o tempo relaxado vs. encostado vs. apertado.
- Cada sessão possui placar próprio, linha do tempo cronológica e histórico salvo separadamente.

### 4. Análise Visual, Dor Facial e Relatório para o Dentista
- **Gráfico Horário SVG**: Mapeia a distribuição de tensão entre 07h e 22h para identificar picos do dia.
- **Ranking de Gatilhos**: Aponta qual atividade concentra maior percentual de apertamento.
- **Diário de Dor Facial (0–10)**: Registra o nível de cansaço muscular diário.
- **Exportação Rápida**: Gera resumo clínico estruturado para compartilhar com o dentista ou fisioterapeuta.

### 5. Módulo de Alívio & Fisioterapia Guiada
- 3 protocolos interativos com timer e feedback háptico:
  1. **Descompressão Rápida (30s)**
  2. **Liberação do Masseter (60s)**
  3. **Controle Articular de Rocabado (45s)**

### 6. Notificações Locais & Nota sobre Botões Interativos
- O app suporta **ações interativas direto na barra de notificação** (`Afastados` | `Encostados` | `Apertando`).
- **Importante sobre Expo Go vs APK Nativo**: No ambiente de desenvolvimento *Expo Go* no Android, o sistema restringe botões customizados por usar um container compartilhado (`host.exp.exponent`). Ao tocar na notificação dentro do Expo Go, o Jaw abre automaticamente o **Modal Instantâneo de Check-in** para você responder em 1 segundo. Ao gerar o APK próprio do Jaw via EAS (`eas.json` já configurado), os botões nativos aparecem diretamente na notificação do sistema.

---

## 🚀 Como Rodar no Celular

```cmd
.\start.bat
```
*(Ou `npm start` usando Node >= 22).*

## 📦 Como Gerar o APK Nativo (Android)

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```
