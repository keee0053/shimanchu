# 環境構築手順

しまんちゅの開発に必要なツールをローカルに入れ、動作を確認するまでの手順。**macOS と Windows の両方に対応**している。
上から順に進めれば、ローカル Supabase につながったアプリがシミュレーター（エミュレーター）で起動するところまでたどり着く。

- 各手順は「**macOS**」「**Windows**」に分けて書いている。自分の OS の方だけ進めればよい
- Windows のコマンドは **PowerShell** で実行する（スタートメニューで「PowerShell」と検索）
- OS に関係ないコマンド（`npm`・`npx`・`supabase`・`git` など）は、macOS はターミナル、Windows は PowerShell でそのまま同じものを実行する

## 0. 全体の流れ

| 手順                                 | 内容                                                                         | 必須           |
| ------------------------------------ | ---------------------------------------------------------------------------- | -------------- |
| [1](#1-共通ツールを入れる)           | パッケージマネージャー・Git・Node.js・Docker・Supabase CLI・VS Code を入れる | ✅             |
| [2](#2-リポジトリを準備する)         | リポジトリを clone し、依存パッケージと環境変数を用意する                    | ✅             |
| [3](#3-ローカル-supabase-を起動する) | ローカル Supabase を起動し、アプリとつなぐ                                   | ✅             |
| [4](#4-アプリを起動する)             | Expo Go・シミュレーター・エミュレーター・EAS の Development Build で起動する | どれか1つ以上  |
| [5](#5-動作確認チェックリスト)       | 型チェック・Lint などが通ることを確認する                                    | ✅             |
| [6](#6-ホストの-supabase-につなぐ)   | チームで共有するホストの Supabase にアプリをつなぐ                           | 必要なときだけ |

### 使うツール

| ツール                  | 用途                                        | macOS                          | Windows                   | 確認コマンド                          |
| ----------------------- | ------------------------------------------- | ------------------------------ | ------------------------- | ------------------------------------- |
| パッケージマネージャー  | ツールのインストール                        | Homebrew                       | winget（標準搭載）+ Scoop | `brew --version` / `winget --version` |
| Git                     | バージョン管理                              | ✅                             | ✅                        | `git --version`                       |
| Node.js 22              | Expo・npm スクリプトの実行                  | nvm で管理                     | fnm で管理                | `node -v`                             |
| Docker                  | ローカル Supabase の実行                    | Docker Desktop または OrbStack | Docker Desktop（WSL 2）   | `docker info`                         |
| Supabase CLI            | ローカル Supabase・マイグレーション・型生成 | ✅                             | ✅                        | `supabase --version`                  |
| Xcode **26.4 以上**     | iOS シミュレーターでのビルド                | ✅                             | ❌ macOS のみ             | `xcodebuild -version`                 |
| Android Studio + JDK 17 | Android エミュレーターでのビルド            | ✅                             | ✅                        | `adb version` / `java -version`       |
| VS Code                 | エディタ（推奨）                            | ✅                             | ✅                        | —                                     |

> **Windows では iOS シミュレーターを使えない**（Xcode が macOS 専用のため）。Windows の人は Android エミュレーターで開発し、iPhone での確認は Expo Go か、macOS のメンバーに頼む。

参考: 環境構築時点（2026-11-01）に macOS で動作を確認したバージョンは Node.js v22.21.0 / npm 10.9.4 / Supabase CLI 2.122.0 / Docker 29.3.1 / Expo SDK 58 / Xcode 27.2（iOS 26.1 シミュレーター）/ JDK 17 / Android 16 エミュレーター。

## 1. 共通ツールを入れる

### 1-1. パッケージマネージャー

**macOS** — Homebrew を入れる。

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
brew --version
```

**Windows** — winget は Windows 10/11 に標準で入っている。Supabase CLI 用に Scoop も入れる。

```powershell
winget --version

# Scoop（Supabase CLI のインストールに使う）
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
Invoke-RestMethod -Uri https://get.scoop.sh | Invoke-Expression
scoop --version
```

### 1-2. Git

**macOS**

```bash
xcode-select --install   # Command Line Tools（Git を含む）。入っていれば「already installed」と出る
```

**Windows**

```powershell
winget install --id Git.Git -e
# インストール後、PowerShell を開き直す
```

**共通** — コミットに使う名前とメールアドレスを設定する（GitHub のアカウントに合わせる）。

```bash
git config --global user.name "GitHubのユーザー名"
git config --global user.email "GitHubに登録したメールアドレス"
git --version
```

> 改行コードはリポジトリの `.gitattributes` で LF に統一しているので、Windows でも `core.autocrlf` の設定を変える必要はない。

### 1-3. Node.js 22

プロジェクトごとに Node.js のバージョンを切り替えられるよう、バージョン管理ツールを使う。リポジトリ直下の `.nvmrc` に `22` と書いてあり、どちらのツールもこれを読む。

**macOS** — [nvm](https://github.com/nvm-sh/nvm)

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
# ターミナルを開き直してから
nvm install 22
nvm alias default 22
```

**Windows** — [fnm](https://github.com/Schniz/fnm)（`.nvmrc` を読めて、ディレクトリ移動時に自動で切り替わる）

```powershell
winget install Schniz.fnm

# PowerShell の起動時に fnm を有効にする
if (-not (Test-Path $PROFILE)) { New-Item $PROFILE -Force }
Add-Content $PROFILE 'fnm env --use-on-cd --shell powershell | Out-String | Invoke-Expression'
# PowerShell を開き直してから
fnm install 22
fnm default 22
```

**確認**

```bash
node -v   # v22.x.x
npm -v
```

### 1-4. Docker

ローカル Supabase は Docker のコンテナで動く。インストール後、**アプリを起動しておく**（起動していないと `supabase start` が失敗する）。

**macOS** — Docker Desktop か OrbStack（Supabase が macOS で推奨。軽い）のどちらか。

```bash
brew install --cask orbstack   # または: brew install --cask docker
```

**Windows** — Docker Desktop を WSL 2 で動かす。

```powershell
wsl --install                       # WSL 2 を有効化（初回のみ。終わったら PC を再起動）
winget install --id Docker.DockerDesktop -e
```

Docker Desktop を起動し、**Settings > General** の「Use the WSL 2 based engine」がオンになっていることを確認する。

> 任意: Supabase のローカルログ（Studio の Logs 画面）を使う場合は、Docker Desktop の **Settings > General** で「Expose daemon on tcp://localhost:2375 without TLS」をオンにする。使わなければ不要。

**確認**

```bash
docker info   # Server: の情報が表示されれば OK。"Cannot connect to the Docker daemon" ならアプリが起動していない
```

### 1-5. Supabase CLI

**macOS**

```bash
brew install supabase/tap/supabase
```

**Windows**

```powershell
scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
scoop install supabase
```

**確認**

```bash
supabase --version
```

更新するときは macOS は `brew upgrade supabase`、Windows は `scoop update supabase`。

### 1-6. VS Code と推奨拡張

**macOS**: `brew install --cask visual-studio-code` ／ **Windows**: `winget install --id Microsoft.VisualStudioCode -e`

リポジトリを開くと右下に「推奨拡張機能をインストールしますか？」と出るのでインストールする。

| 拡張機能   | 用途                                                   |
| ---------- | ------------------------------------------------------ |
| Expo Tools | `app.json` の補完・デバッグ                            |
| ESLint     | Lint エラーをエディタ上に表示                          |
| Prettier   | 保存時に自動整形（`.vscode/settings.json` で設定済み） |

## 2. リポジトリを準備する

### 2-1. clone して develop ブランチに切り替える

> **Windows**: `C:\dev\shimanchu` のように**短いパス**に clone する。Android のビルドはパスが長いと失敗することがある（Windows のパス長の上限 260 文字に引っかかる）。日本語やスペースを含むフォルダも避ける。

**macOS**

```bash
git clone https://github.com/keee0053/shimanchu.git
cd shimanchu
git switch develop
nvm use
```

**Windows**

```powershell
mkdir C:\dev -Force
cd C:\dev
git clone https://github.com/keee0053/shimanchu.git
cd shimanchu
git switch develop
node -v   # fnm が .nvmrc を読んで v22.x.x になっていることを確認
```

作業はここから `feature/PascalCase` のブランチを切って行う（[CONTRIBUTING.md](../CONTRIBUTING.md)）。

### 2-2. 依存パッケージを入れる

```bash
npm install
```

このとき Git フックも自動で有効になり、`✔ Git フックを有効にしました（.githooks/）` と表示される。以降、ルールに沿わないコミットメッセージや、型チェック・Lint が通らない push は自動で止められる（[CONTRIBUTING.md](../CONTRIBUTING.md#git-フックと-ci-による自動チェック)）。

> パッケージを**追加**するときは `npm install <pkg>` ではなく `npx expo install <pkg>` を使う（SDK に合うバージョンが入る）。

### 2-3. 環境変数ファイルを作る

**macOS**

```bash
cp .env.example .env.local
```

**Windows**

```powershell
Copy-Item .env.example .env.local
```

値は次の手順 3 で Supabase を起動してから記入する。`.env.local` は git 管理外なので、コミットされない。

## 3. ローカル Supabase を起動する

ここからのコマンドは macOS / Windows 共通。

### 3-1. 起動

Docker が起動していることを確認してから:

```bash
supabase start
```

初回は Docker イメージのダウンロードで数分〜十数分かかる。終わると URL とキーの一覧が表示される。

### 3-2. `.env.local` に値を記入する

```bash
supabase status
```

表示された値を `.env.local` に書く。

| `supabase status` の表示                                       | `.env.local` の変数                    |
| -------------------------------------------------------------- | -------------------------------------- |
| Project URL（`http://127.0.0.1:54321`）                        | `EXPO_PUBLIC_SUPABASE_URL`             |
| Authentication Keys の **Publishable**（`sb_publishable_...`） | `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |

> ⚠️ **Secret**（`sb_secret_...`）キーはアプリに入れない。`EXPO_PUBLIC_` 付きの変数はアプリに埋め込まれ、誰でも見られる。
>
> ⚠️ 実機や Android エミュレーターから接続するときは `127.0.0.1` では届かない（[トラブルシューティング](#アプリから-supabase-につながらない)）。

### 3-3. 動作確認

- `supabase status` の **Studio** の URL（通常 `http://127.0.0.1:54323`）をブラウザで開き、Supabase Studio が表示されれば OK
- マイグレーションがあれば、DB の型を生成できることを確認する:

```bash
npm run gen:types   # src/infrastructure/supabase/database.types.ts が生成される
```

### 3-4. テストユーザーを作る

ログインしていないとアプリの画面に入れない（ログイン画面だけが開く）。ローカルの Supabase では Google ログインを使えないので（[6-6](#6-6-google-ログインを試す)）、メールアドレスとパスワードのテストユーザーを使う。作り方は次の2つ。

- **アプリで新規登録する**: 新規登録画面でメールアドレス（例: `tester1@example.test`）とパスワードを入れる。確認コードのメールは実際には送られず、ローカルの Mailpit に届く。`supabase status` に出る Mailpit の URL（`http://127.0.0.1:54324` など）を開き、届いた6桁のコードをアプリに入力する
- **Studio で作る**: Supabase Studio（`http://127.0.0.1:54323`）の **Authentication** → **Users** → **Add user** → **Create new user** で、メールアドレスとパスワードを入れ、**Auto Confirm User** にチェックを入れたまま作る。ログイン画面のメールアドレスの欄でログインする

パスワードは8文字以上で、半角の英字と数字を両方含める（`supabase/config.toml` の `minimum_password_length`・`password_requirements`）。`config.toml` を変えたあとは、`supabase stop` → `supabase start` で起動し直すと反映される。

ログインすると、プロフィールがまだなければ初回設定、あればホームに移る。初回設定からやり直したいときは、Studio の **Table Editor** で `profiles` からそのユーザーの行を消す（または `supabase db reset` で DB ごと作り直し、テストユーザーも作り直す）。

### 3-5. 停止（作業を終えるとき）

> ⚠️ 環境構築の途中では実行しない。このまま手順 4 に進む（Supabase を止めるとアプリから接続できない）。

開発を終えるときに止める:

```bash
supabase stop
```

データはコンテナのボリュームに残るので、次回 `supabase start` で元の状態に戻る。マイグレーションから DB を作り直したいときは `supabase db reset`。

## 4. アプリを起動する

用途と OS に応じて選ぶ。位置情報まわりの開発をするなら 4-2・4-3・4-4（Development Build）のどれかが必要。

| 方法                          | macOS | Windows                  | 位置情報（フォアグラウンド） | バックグラウンド位置情報 |
| ----------------------------- | ----- | ------------------------ | ---------------------------- | ------------------------ |
| 4-1. Expo Go（スマホ実機）    | ✅    | ✅                       | ○                            | ×                        |
| 4-2. iOS シミュレーター       | ✅    | ❌                       | ○（場所は手動で指定）        | △（※）                   |
| 4-3. Android エミュレーター   | ✅    | ✅                       | ○（場所は手動で指定）        | △（※）                   |
| 4-4. EAS の Development Build | ✅    | ✅（Android の実機のみ） | ○                            | △（※）                   |
| Web（`npx expo start --web`） | ✅    | ✅                       | △                            | ×（見た目の確認用）      |

※ バックグラウンド位置情報（家・学校の出入りのジオフェンス。#71）は Development Build でだけ使える。`app.json` の権限を変えたら、Development Build を作り直す。シミュレーターでは、位置を動かして出入りを試せる（アプリを閉じた状態の動きや電池の減り方は実機で確かめる）。

### 4-1. Expo Go（手軽に画面を確認する）

1. スマホに **Expo Go** をインストールする（App Store / Google Play）。プロジェクトの Expo SDK（58）に対応したバージョンであること
2. PC とスマホを同じ Wi-Fi につなぐ
3. **iPhone の場合のみ**: PC で `npx expo login` を実行し、Expo Go アプリでも**同じ Expo アカウント**にサインインする（iPhone の実機で開発サーバーのプロジェクトを開くには、両方が同じアカウントでサインインしている必要がある。Android・シミュレーターでは不要）
4. 開発サーバーを Expo Go 向けに起動し、表示された QR コードをスマホで読み取る

```bash
npx expo start --go
```

> このプロジェクトには `expo-dev-client` が入っているので、`--go` を付けないと Development Build 向けに起動する（Expo Go では開けない）。起動後にターミナルで `s` を押して切り替えることもできる。
>
> **Windows**: 初回起動時に「Windows セキュリティの重要な警告」で Node.js の通信の許可を求められたら、**プライベート ネットワーク**を許可する。許可しないとスマホから接続できない。
>
> Expo Go は Expo に含まれるネイティブモジュールしか使えない。バックグラウンド位置情報など、Expo Go に含まれない機能を使うには 4-2 / 4-3 の Development Build が必要。

### 4-2. iOS シミュレーター（macOS のみ）

1. Mac App Store から **Xcode** をインストールする。Expo SDK 58 には **Xcode 26.4 以上**が必要（古いと Swift のコンパイルエラー `sending 'slot' risks causing data races` などでビルドが失敗する）。入っている場合も App Store で最新に更新する
2. Xcode を開き、**Settings… > Components** の **Platform Support > iOS** で **Get** を押してシミュレーターを入れる
3. **Settings… > Locations** の **Command Line Tools** で最新の Xcode を選ぶ（ターミナルで行う場合は下のコマンド。Mac のログインパスワードを聞かれる）

   ```bash
   sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
   ```

4. iOS ビルドで使う **CocoaPods** を入れる（Expo の公式手順には書かれていないが、`npx expo run:ios` の中で使われる）

   ```bash
   brew install cocoapods
   ```

確認:

```bash
xcode-select -p         # /Applications/Xcode.app/Contents/Developer（CommandLineTools になっていたら手順 3 をやり直す）
xcodebuild -version     # Xcode 26.4 以上なら OK
xcrun simctl list runtimes   # iOS xx.x が1つ以上表示されれば OK。空なら手順 2 のシミュレーターが入っていない
pod --version
```

> シミュレーターは `xcodebuild -downloadPlatform iOS` でもダウンロードできる（8GB 前後）。

ビルドして起動（初回はネイティブのビルドで数分かかる）:

```bash
npx expo run:ios
```

`ios/` ディレクトリが自動生成されるが、git 管理外で、直接編集しない。

**位置情報のテスト**: シミュレーターのメニュー **Features > Location** から現在地を指定できる（Custom Location で緯度経度を入力）。

### 4-3. Android エミュレーター

#### JDK 17 を入れる

React Native のビルドには **JDK 17** が必要。別のバージョンが入っていても `JAVA_HOME` で 17 を指定すればよい。

**macOS**

```bash
brew install --cask zulu@17
```

> `zulu@17` のインストールでは Mac のログインパスワードを聞かれる。パスワードなしで入れたい場合は `brew install openjdk@17` でもよい（その場合、下の `JAVA_HOME` は `/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home` にする）。

**Windows**

```powershell
winget install --id Microsoft.OpenJDK.17 -e
```

#### Android Studio を入れる

**macOS**: `brew install --cask android-studio` ／ **Windows**: `winget install --id Google.AndroidStudio -e`

1. Android Studio を起動し、セットアップで Install Type に **Standard** を選ぶ。Android Virtual Device にもチェックを入れ、ライセンスはすべて同意する
2. **Settings > Languages & Frameworks > Android SDK** で次を入れる
   - **SDK Platforms** タブ: Android 16（Baklava）の **Android SDK Platform 36** と **Sources for Android 36**
   - **SDK Tools** タブ: **Android SDK Build-Tools** と **Android Emulator**

   > このプロジェクト（React Native 0.88）は実際には **SDK Platform 37・Build-Tools 37 / 36・NDK 27.1・CMake 3.22.1** を使う。ライセンスに同意していれば、初回の `npx expo run:android` で Gradle が自動でダウンロードするので、手で入れなくてよい（そのぶん初回のビルドは時間がかかる）。

3. 同じ画面の **Android SDK Location** に表示されるパスを控える（既定は macOS: `~/Library/Android/sdk`、Windows: `%LOCALAPPDATA%\Android\Sdk`）

#### 環境変数を設定する

**macOS** — `~/.zshrc` に追加して読み込み直す。

```bash
cat >> ~/.zshrc <<'EOF'
export JAVA_HOME=/Library/Java/JavaVirtualMachines/zulu-17.jdk/Contents/Home
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/platform-tools
EOF
source ~/.zshrc
```

**Windows** — ユーザー環境変数に設定する（PowerShell で実行後、**PowerShell と VS Code を開き直す**）。

```powershell
# JDK 17 のインストール先（バージョン番号の部分はフォルダ名に合わせる）
Get-ChildItem "C:\Program Files\Microsoft" -Filter "jdk-17*"
[Environment]::SetEnvironmentVariable("JAVA_HOME", "C:\Program Files\Microsoft\jdk-17.x.x-hotspot", "User")

# Android SDK
[Environment]::SetEnvironmentVariable("ANDROID_HOME", "$env:LOCALAPPDATA\Android\Sdk", "User")
$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
[Environment]::SetEnvironmentVariable("Path", "$userPath;$env:LOCALAPPDATA\Android\Sdk\platform-tools;$env:LOCALAPPDATA\Android\Sdk\emulator", "User")
```

> 画面で設定する場合: コントロールパネル > ユーザー アカウント > ユーザー アカウント > **環境変数の変更** から、`JAVA_HOME` と `ANDROID_HOME` を新規作成し、`Path` に `platform-tools` と `emulator` のフォルダを追加する。

#### エミュレーターを作って起動する

Android Studio の **More Actions > Virtual Device Manager > Create virtual device** でエミュレーターを作り、▶ で起動する。

> **Windows**: エミュレーターが起動しない・極端に遅い場合は、BIOS で仮想化（Intel VT-x / AMD-V）が有効か、Windows の機能で「Windows ハイパーバイザー プラットフォーム」が有効か確認する。

**確認**

```bash
java -version   # 17.x.x
adb version
adb devices     # 起動中のエミュレーターが表示される
```

**ビルドして起動**

```bash
npx expo run:android   # npm run android でも同じ
```

- **初回は 15〜20 分ほどかかる**（Gradle 本体・ライブラリ・SDK 37・NDK などのダウンロードと、C++ のコンパイルがあるため）。2 回目以降は数十秒で終わる
- `android/` ディレクトリが自動生成されるが、git 管理外で、直接編集しない
- iOS の開発サーバーを同時に動かしている場合はポートがぶつかるので、`npx expo run:android --port 8082` のように別のポートを指定する

**位置情報のテスト**: エミュレーター横の **…（Extended controls）> Location** から現在地を指定できる。

> Android エミュレーターから見た `127.0.0.1` はエミュレーター自身を指す。`.env.local` の `EXPO_PUBLIC_SUPABASE_URL` を `http://10.0.2.2:54321` にする（[トラブルシューティング](#アプリから-supabase-につながらない)）。

### 4-4. EAS で Development Build を作る（クラウドでビルドする）

4-2・4-3 は手元の Xcode・Android Studio でビルドする。EAS Build を使うと、**Expo のサーバーでビルド**して、できたアプリを実機やシミュレーターに入れられる。Android Studio を入れなくても Android の実機で試せる。

**準備**

1. Expo の組織に招待してもらう（[6-2](#6-2-各サービスに招待してもらう)）
2. EAS CLI で、招待された Expo のアカウントにログインする

```bash
npx eas-cli@latest login
npx eas-cli@latest whoami   # Accounts に yuuuki16s-team が表示されれば OK
```

**ビルドのプロファイル**（`eas.json`）

| プロファイル            | 用途                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------ |
| `development`           | Development Build。Android の実機に入れる（iOS の実機は Apple Developer Program を契約してから） |
| `development-simulator` | iOS シミュレーター用の Development Build（中身は `development` と同じ）                          |
| `preview`               | チーム内に配布する確認用のビルド。JS もアプリに入るので開発サーバーはいらない。Android は APK    |
| `production`            | ストアに出すビルド。ビルド番号は EAS 側で自動で増える                                            |

**Android の実機**

```bash
npx eas-cli@latest build --platform android --profile development
```

1. ビルドが終わると、ターミナルに QR コードと URL が出る（expo.dev の組織のプロジェクトの **Builds** からも開ける）。スマホで開いて APK をダウンロードし、インストールする（「提供元不明のアプリ」の許可を求められたら許可する）
2. PC とスマホを同じ Wi-Fi につなぎ、開発サーバーを起動する。インストールしたアプリ（しまんちゅ）を開き、表示された開発サーバーを選ぶ（または QR コードを読み取る）

```bash
npx expo start
```

**iOS シミュレーター（macOS のみ）**

4-2 の Xcode とシミュレーターを入れておく（ビルドはクラウドで行うので CocoaPods はいらない）。

```bash
npx eas-cli@latest build --platform ios --profile development-simulator
npx eas-cli@latest build:run --platform ios --latest   # 最新のビルドをシミュレーターに入れて起動する
npx expo start
```

**作り直しが必要なとき**

Development Build は、アプリの JS を開発サーバーから読み込む。**JS・TypeScript だけの変更なら作り直さなくてよい**。次のときだけビルドし直す。

- ネイティブのコードを含むパッケージを追加・更新したとき
- `app.json` や `app.config.ts` を変えたとき（権限・プラグイン・アイコン・`ANDROID_GOOGLE_MAPS_API_KEY` など）
- Expo SDK を上げたとき

誰かが作り直したビルドは expo.dev の **Builds** から入れられるので、全員がビルドする必要はない。

**環境変数**

- EAS Build は `.env.local` を使わない（git 管理外なのでサーバーに送られない）。ホストの Supabase の `EXPO_PUBLIC_SUPABASE_URL`・`EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` は、EAS の環境変数（`development`・`preview`・`production` の3つ）に登録してある。各プロファイルの `environment` で、どれを使うかが決まる
- Development Build で開発サーバーにつないでいる間は、JS を手元から読み込むので、**手元の `.env.local` の値が使われる**。EAS の環境変数がアプリに入るのは、JS をアプリに入れる `preview`・`production` のビルド
- 値を確かめる・変えるときは、expo.dev のプロジェクトの **Environment variables** を開く。`service_role` キーなどの秘密情報は登録しない（[6-4](#6-4-使ってはいけないもの)）

> 無料プランでは、1か月にビルドできる回数に上限があり、混んでいると順番待ちになる。JS だけの変更でビルドし直さない。

## 5. 動作確認チェックリスト

すべて通れば環境構築は完了（macOS / Windows 共通）。

```bash
node -v                  # v22.x.x
docker info              # エラーにならない
supabase status          # ローカル Supabase が起動している
npx expo-doctor          # "No issues detected!"
npx tsc --noEmit         # 型チェック
npm run lint             # ESLint
npm run lint:unused             # 未使用のファイル・export・依存パッケージ
npm run format:check     # Prettier
npm test                 # テスト（テストがなくても成功する）
git config core.hooksPath  # .githooks（Git フックが有効）
npx expo start           # アプリが起動し、画面が表示される
```

## 6. ホストの Supabase につなぐ

手順 1〜5 はローカルの Supabase で開発する手順。実機どうしで友達の動きを確かめたいときなど、**チームで共有するホストの Supabase** を使う場合はこの手順でつなぐ。普段の開発はローカルの Supabase で行う。

### 6-1. ホスト環境の構成

| サービス    | 内容                                                                                                                                 | オーナー |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| Supabase    | 組織の中にプロジェクトが **1つだけ**（開発用と本番用は分けていない）。**無料プラン**、リージョンは東京                               | Yuuuki16 |
| Expo（EAS） | 組織 `yuuuki16s-team` の中にプロジェクト `shimanchu`。ビルドの手順は [4-4](#4-4-eas-で-development-build-を作るクラウドでビルドする) | Yuuuki16 |

- ホストの Supabase はチーム全員で共有している。ほかの人のデータを消したり、大量のテストデータを入れたりしない
- **無料プランのプロジェクトは、1週間使われないと一時停止する。** つながらないときは、ダッシュボードでプロジェクトが「Paused」になっていないか確認し、なっていればプロジェクトの画面から再開する（再開の操作ができなければ Yuuuki16 に頼む）
- マイグレーションは、`develop` にマージされたときに GitHub Actions で自動でホストに反映される（[6-5](#6-5-マイグレーションのホストへの反映)）。手作業で `supabase db push` しない

### 6-2. 各サービスに招待してもらう

Yuuuki16 に、招待してほしいサービスと、そのサービスで使うメールアドレス（Expo はユーザー名でもよい）を伝える。招待メールが届いたら承認する。

メンバーの権限は、Supabase・Expo とも **Developer**。組織の設定・課金・メンバーの管理は Yuuuki16 が行う。

- Supabase の Developer: プロジェクトの中身（テーブル・データなど）は操作できるが、プロジェクトの設定は変えられない
- Expo の Developer: プロジェクトの作成・ビルド・アップデートの配信・認証情報の管理ができる

> Supabase の招待は **24 時間で切れる**。期限が切れたら、もう一度招待してもらう。Expo は先に Expo のアカウントを作っておく。

| サービス | 必要な人 | 招待されたあと                                                                                                                      |
| -------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Supabase | 全員     | ダッシュボード（supabase.com）で組織とプロジェクトが見えることを確認する                                                            |
| Expo     | 全員     | expo.dev で、左上のアカウント切り替えに組織が表示されることを確認する。手元では `npx expo login` で同じアカウントにログインしておく |

### 6-3. `.env.local` をホスト向けに書き換える

Supabase のダッシュボードでプロジェクトを開き、**Project Settings の API の項目**（画面上部の **Connect** ボタンからも見られる）で次の2つを確認して、`.env.local` に書く。

| ダッシュボードの表示                                  | `.env.local` の変数                    |
| ----------------------------------------------------- | -------------------------------------- |
| Project URL（`https://<プロジェクトID>.supabase.co`） | `EXPO_PUBLIC_SUPABASE_URL`             |
| **Publishable** キー（`sb_publishable_...`）          | `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |

書き換えたら、キャッシュを消して開発サーバーを起動し直す（`EXPO_PUBLIC_` の変数はビルド時に埋め込まれるため）。

```bash
npx expo start -c
```

- ローカルの Supabase に戻すときは、[3-2](#3-2-envlocal-に値を記入する) の値に書き戻して、同じく `npx expo start -c` で起動し直す。`.env.example` と同じように、ローカル用とホスト用の値を `.env.local` に両方書いておき、使わない方をコメント（`#`）にすると切り替えやすい
- ホストの Supabase は HTTPS の URL なので、Android エミュレーターや実機でも [トラブルシューティング](#アプリから-supabase-につながらない) の URL の書き換えはいらない

### 6-4. 使ってはいけないもの

- ⚠️ **`service_role` キー（Secret キー、`sb_secret_...`）はアプリでは使わない。** RLS を無視して全データを読み書きできるキーなので、アプリ・`.env.local`・Git には書かない。サーバー側で必要な設定は Yuuuki16 が管理する
- ⚠️ **DB のパスワードは Yuuuki16 だけが管理する。** ほかのメンバーは使わない
- URL・キー・パスワードの値を、リポジトリ・Issue・PR・チャットに書かない（公開キーも、ここに書く必要はない）

### 6-5. マイグレーションのホストへの反映

`supabase/migrations/` のマイグレーションは、GitHub Actions のワークフロー「マイグレーション」（`.github/workflows/migrations.yml`）がホストの Supabase に反映する。**手作業で `supabase db push` はしない。**

| いつ                                       | 何をする                                                                                                                                   |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `develop` 向けの PR を作った・更新したとき | 「マイグレーションの検査」で、追加のしかたが正しいかを確かめる（ホストの DB には触らない）                                                 |
| `develop` にマージされたとき               | 「ホストに反映」で、まだ反映していないマイグレーションをホストに当て、Edge Function をデプロイする。同時に2つ動かず、1つずつ順番に実行する |
| Actions の画面から手動で実行したとき       | 失敗したときの再実行用。`develop` を選んだときだけ動く                                                                                     |

- `supabase/migrations/`・`supabase/functions/`・`supabase/config.toml`・ワークフローのファイルに変更がない PR・マージでは動かない
- 「ホストに反映」では、当てる前に「反映するマイグレーションの確認」のステップで、何が当たるかをログに出す
- 近い時間にマージされた PR どうしでマイグレーションの日時が前後しても止まらないように、`--include-all` を付けている

#### PR の「マイグレーションの検査」で見ていること

| 検査                                                          | 失敗したときの直し方                                                                                                                                               |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 既存のマイグレーションを変更・削除していないか                | マージ済みのマイグレーションは、ホストに反映済みなので直しても当たらない（ホストとローカルの DB がずれる）。変更を戻して、**新しいマイグレーションを追加して直す** |
| 追加したマイグレーションの日時が `develop` の最新より新しいか | 古い日時のまま当てると、ホスト（マージした順）とローカルの `supabase db reset`（日時の順）で当たる順番が変わる。`supabase migration new` で作り直して中身を移す    |

#### Secrets と Environment

ホストの DB を操作できる Secrets は、GitHub の **Environment「`supabase-host`」** にだけ置き、`develop` からしか使えないようにしている。PR のコード（ワークフローを書き換えたものも含む）からホストの DB を操作できないようにするため。設定はリポジトリのオーナーと Yuuuki16 が行う。

| 設定する場所                                                 | 内容                                                                                              |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| Settings → Environments → `supabase-host`                    | **Deployment branches and tags** を「Selected branches and tags」にして、`develop` だけを許可する |
| 同じ Environment の **Environment secrets**                  | `SUPABASE_ACCESS_TOKEN`・`SUPABASE_DB_PASSWORD`・`SUPABASE_PROJECT_REF`                           |
| Settings → Secrets and variables → Actions（リポジトリ全体） | 上の3つは**置かない**（置くと、どのブランチのワークフローからも使えてしまう）                     |

`SUPABASE_ACCESS_TOKEN` は、Supabase Dashboard の **Access Tokens** で Yuuuki16 が発行する。権限は **Preset を「No access」にしたうえで、次の項目だけ**を付ける（CI の `supabase link`・`supabase db push`・`supabase functions deploy` に必要な分）。

| セクション           | 項目                                                    | 権限           |
| -------------------- | ------------------------------------------------------- | -------------- |
| スコープ             | **Organization**（ホストのプロジェクトがある組織）      | —              |
| Project              | Project settings                                        | Read           |
| Database             | Database・Database config・Connection pooling           | Read           |
| Database             | Migrations                                              | Read and write |
| Application services | API keys・**API key secrets**（`supabase link` が読む） | Read           |
| Application services | Edge Functions                                          | Read and write |

ほかの項目（Backups・Network restrictions・Auth・Storage・Edge function secrets など）は No access のままにする。足りないと「ホストのプロジェクトにつなぐ」などで止まるので、下の「失敗したとき」を見る。

トークンを GitHub に登録するときは、**普段のターミナル**で次を実行し、`? Paste your secret` と聞かれてからトークンを貼る（値は画面にもログにも出ない）。`pbpaste | gh secret set ...` は使わない（コマンドをコピーした時点でクリップボードがコマンドに置き換わり、トークンの代わりにコマンドの文字列が登録される）。

```bash
gh secret set SUPABASE_ACCESS_TOKEN --env supabase-host --repo keee0053/shimanchu
```

#### 失敗したとき

GitHub の **Actions** タブで「マイグレーション」の実行を開き、赤くなっているステップのログを見る。

| 失敗したステップ・ログ                                                                                           | 原因と対応                                                                                                                                                                                                                                     |
| ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 「Secrets の確認」で `Secrets に 〜 が登録されていません`                                                        | Environment「`supabase-host`」に Secrets が未登録。Yuuuki16 に登録を頼む                                                                                                                                                                       |
| 「ホストのプロジェクトにつなぐ」で `Unauthorized` / 権限のエラー                                                 | アクセストークンの期限切れか権限不足。Yuuuki16 にトークンを発行し直してもらう                                                                                                                                                                  |
| 「ホストのプロジェクトにつなぐ」で接続できない・タイムアウト                                                     | プロジェクトが一時停止（Paused）していないかダッシュボードで確認する。再開したら、Actions の画面から「Re-run jobs」で再実行する                                                                                                                |
| 「ホストのプロジェクトにつなぐ」で `Invalid access token format`                                                 | 登録した値がトークンになっていない（コマンドの文字列や前後の空白が入った）。上の `gh secret set` で、聞かれてからトークンを貼り直す                                                                                                            |
| 「ホストのプロジェクトにつなぐ」で `Missing required permission(s): api_gateway_keys_read`                       | トークンに API keys の読み取り権限がない。上の表の権限でトークンを発行し直す                                                                                                                                                                   |
| 「ホストのプロジェクトにつなぐ」で `Your account does not have the necessary privileges to access this endpoint` | 足りない権限の名前が出ないが、API key secrets の読み取り権限がないときにこうなる。上の表の権限でトークンを発行し直す                                                                                                                           |
| 「Edge Function をホストに反映」で `Missing required permission(s): edge_functions_write`                        | アクセストークンに Edge Functions の書き込み権限がない。Yuuuki16 に権限を付けたトークンを発行し直してもらい、Secrets を差し替えて「Re-run jobs」で再実行する（マイグレーションは前のステップで反映済みなので、再実行しても二重には当たらない） |
| 「ホストに反映」で SQL のエラー（`ERROR: relation ... already exists` など）                                     | マイグレーションの中身の誤り。下の「反映に失敗したマイグレーションを直す」の手順で直す                                                                                                                                                         |

#### 反映に失敗したマイグレーションを直す

失敗したマイグレーションは、ホストに「反映済み」と記録されない。そのため、**新しいマイグレーションを足しても直らない**（次の反映でも失敗したものが先に実行され、また失敗する。直すまで、それ以降のマイグレーションもすべて反映されない）。

1. ローカルで `supabase db reset` して、同じエラーが出るか確かめる
2. **失敗したマイグレーションのファイルそのものを直す** PR を出す。既存のマイグレーションの変更になるので、PR に **`migration-fix` ラベル**を付けて「マイグレーションの検査」を通す（このときだけ使う）
3. マージされると、直したマイグレーションから続きが当たる。それより前のマイグレーションは反映済みのまま残る
4. 直したマイグレーションを手元で当てていた人は、`supabase db reset` でローカルの DB を作り直す

> 失敗の仕方によっては、ホストの DB に途中まで作られたもの（テーブルなど）が残ったり、反映の記録が実際とずれたりすることがある。直したマイグレーションでも同じエラーが続くときは、Yuuuki16 に、ダッシュボードの状態の確認と `supabase migration repair` での記録の修正を頼む。

### 6-6. Google ログインを試す

Google ログインは**ホストの Supabase でだけ**試せる。ローカルの Supabase では Google のプロバイダを有効にしない（クライアントシークレットを各自の手元に配らないため）。ローカルで開発するときは、メールアドレスとパスワードのテストユーザーでログインする（[3-4](#3-4-テストユーザーを作る)）。

### 6-7. アカウント削除の定期実行

アカウント削除の Edge Function は、`develop` に反映されると GitHub Actions がホストへデプロイする。実行は `pg_cron` が毎日 03:00 UTC に開始する。マイグレーションを `develop` に反映する前に、Yuuuki16 がホストの Supabase Dashboard の **Database → Vault** で次の2つを登録する（値はチャットや Git に書かない）。Vault がまだ有効でなければ **Database → Extensions** で `supabase_vault` を有効にする。

| 名前               | 値                                                                                            |
| ------------------ | --------------------------------------------------------------------------------------------- |
| `project_url`      | Project URL（`https://<プロジェクトID>.supabase.co`）                                         |
| `service_role_key` | Supabase Dashboard の **Edge Functions の `SUPABASE_SECRET_KEYS.default` と同じ Secret キー** |

このキーは Edge Function と Vault だけで使い、アプリ・`.env.local`・GitHub Actions のログには置かない。`SUPABASE_SECRET_KEYS` から読み込んだキーと Vault の値が一致していることを確認する。キーをローテーションしたら Vault の `service_role_key` も更新する。

Edge Function の実行ログは Supabase Dashboard の **Edge Functions → Logs** で確認する。Cron の job `delete-expired-accounts` は毎日、期限を過ぎた申請のプロフィール画像を消してから Auth ユーザーを削除する。

**準備**

1. Yuuuki16 に、ログインに使う **Google アカウント（Gmail）** を伝え、Google Cloud の OAuth 同意画面の **テストユーザー** に追加してもらう。公開ステータスが「テスト中」の間は、テストユーザーに入っていないアカウントは「アクセスをブロック」と出てログインできない
2. `.env.local` をホスト向けに書き換える（[6-3](#6-3-envlocal-をホスト向けに書き換える)）
3. **Development Build** で起動する（4-2・4-3、または EAS で作ったビルド）。Expo Go では、ログインのあとアプリに戻れない（戻り先の `shimanchu://` が Expo Go では使えないため）

**ログインする**

ログインしていなければ、起動するとログイン画面が開く。「Google で続ける」を押すと、アプリの中にブラウザが開く。アカウントを選んでログインすると、アプリに戻る。プロフィールがまだなければ初回設定、あればホームに移る。ログイン状態は端末に保存されるので、アプリを再起動してもログインしたまま。

> Google アカウントにパスキーを設定していると、シミュレーターでは「QR コードをスキャン」と出る。QR コードの画面を閉じて、Google の画面の「別の方法を試す」からパスワードでログインする（パスキーのある iPhone で QR コードを読み取ってもよい）

> 仕組み: Supabase の `signInWithOAuth` で Google のログイン画面の URL を作り、`expo-web-browser` で開く。ログインが終わると `shimanchu://auth/callback` に戻り、受け取ったコードをセッションに替える（PKCE）。Google Cloud と Supabase の設定は #3 で行った。戻り先は Supabase の Auth の Redirect URLs に `shimanchu://**` として登録してある

### 6-8. メールアドレスでの登録とメールの送信（Auth の設定）

メールアドレスでの新規登録・パスワードの再設定（#141）では、メールで届く6桁の確認コードをアプリで入力する。ホストの Auth の設定は `supabase/config.toml` からも CI からも反映されないので、**Yuuuki16 がダッシュボードで設定・管理する**（#142）。`supabase config push` は使わない（ローカルの設定では Google ログインが無効で、戻り先も `127.0.0.1` なので、ホストの Google ログインが壊れる）。

ホストの今の設定は次のとおり。ローカル（`supabase/config.toml`）と同じにしてあり、どちらかを変えるときはもう片方も合わせる。

| 項目                 | 値                                                                                                                                                                | ダッシュボードの場所                                                    |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| メールアドレスの確認 | 必須（Confirm email をオン）                                                                                                                                      | Authentication → Sign In / Providers → Email                            |
| 確認コードの桁数     | 6桁（アプリの `EMAIL_AUTH_RULES.VERIFICATION_CODE_LENGTH` と同じ）                                                                                                | 同じ画面の Email OTP Length                                             |
| パスワード           | 8文字以上・英字と数字を両方含む                                                                                                                                   | 同じ画面の Minimum password length と Password Requirements             |
| メールの件名・本文   | 「【しまんちゅ】メールアドレスの確認コード」「【しまんちゅ】パスワード再設定の確認コード」。本文は `supabase/templates/confirmation.html`・`recovery.html` と同じ | Authentication → Emails → Templates の Confirm signup と Reset password |
| メールの送信（SMTP） | チーム用の Gmail（`smtp.gmail.com`・ポート 465・アプリパスワード）。表示名は「しまんちゅ」                                                                        | Authentication → Emails → SMTP Settings                                 |
| メールの送信数の上限 | 1時間に30通（Gmail で送れるのは1日500通ほど）                                                                                                                     | Authentication → Rate Limits                                            |

- メールの文面は `{{ .Token }}`（6桁のコード）を必ず含める。Supabase の標準の文面はリンクだけで、コードが入っていない
- 無料プランでは、SMTP を設定しないとメールの文面を変えられない。また、標準のメール送信では、組織のメンバーにしかメールが届かない
- Gmail の SMTP は開発中の仮の送信元。一般に公開する前に、独自ドメインを用意して Resend などに切り替える
- Gmail のアドレスとアプリパスワードはチャットや Git に書かない。アプリパスワードを作り直したら、SMTP Settings の Password も更新する

**メールが届かないとき**

アプリの新規登録で「確認コードのメールを送れませんでした」と出たら、Supabase からメールを送れていない。ダッシュボードの **Logs → Auth** で、`user_confirmation_requested` などの行の `error` を見る。

| `error`                                        | 原因と直し方                                                                                                                                                                                                                 |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `535 5.7.8 Username and Password not accepted` | Gmail にログインできていない。アプリパスワードではなく普段のパスワードを入れた・アドレスとアプリパスワードのアカウントが違う・写し間違い。Gmail で2段階認証をオンにし、アプリパスワードを作り直して SMTP Settings に入れ直す |
| `over_email_send_rate_limit`                   | 送信数の上限を超えた。時間をおくか、Rate Limits を見直す                                                                                                                                                                     |

エラーがないのに届かないときは、迷惑メールのフォルダを確かめる。

### 6-9. Android の地図を表示する（Google Maps API キー）

場所登録画面の地図は、iOS では Apple Maps を使うため設定不要で動くが、Android では Google Maps（Maps SDK for Android）の API キーが必要になる（#87）。
API キーが未設定のままビルドした Android アプリでもクラッシュはせず、「現在地を登録」ボタンだけで登録できるフォールバック表示になる。

#### 1. Google Cloud で API キーを発行する

Google Cloud のプロジェクト（#3 の Google ログイン用プロジェクトと同じもの、または個人確認用のプロジェクト）で次を行う。Maps SDK for Android の利用にはプロジェクトに請求先アカウントの紐づけが必要（月ごとの無料枠がある）。

1. **API とサービス → ライブラリ** から **Maps SDK for Android** を検索して有効にする
2. **API とサービス → 認証情報 → 認証情報を作成 → API キー** でキーを作成する
3. 作成したキーの編集画面で、以下の2つの制限を必ず設定する
   - **アプリケーションの制限**: **Android アプリ** を選び、パッケージ名 `com.shimanchu.app` と署名証明書の SHA-1 フィンガープリントを登録する
   - **API の制限**: **キーを制限** を選び、**Maps SDK for Android** だけをチェックする

ローカルのデバッグビルド（`npx expo run:android`）で使う SHA-1 は次のコマンドで確認できる（パスワードは `android`）。

```bash
keytool -list -v -keystore android/app/debug.keystore -alias androiddebugkey -storepass android -keypass android | grep SHA1
```

EAS Build でビルドした APK を使う場合は、EAS 側の Android 署名キーの SHA-1（`npx eas-cli@latest credentials -p android` で確認）も合わせて登録する。

#### 2. ローカルの `.env.local` に設定してビルドする

`.env.local` に次を追記する（`EXPO_PUBLIC_` は付けない）。値はリポジトリ・Issue・PR・チャットに書かない。

```env
ANDROID_GOOGLE_MAPS_API_KEY=<発行した API キー>
```

`app.config.ts` がこの値を読み込み、`react-native-maps` のプラグイン経由で `AndroidManifest.xml` に埋め込む（アプリ側の表示切り替えは `extra.androidMapsEnabled` のフラグで判定する）。

設定・変更したあとは、ネイティブ側に反映するため **Development Build を作り直す**（`npx expo start` だけでは反映されない）。

```bash
npx expo prebuild --platform android --clean
npx expo run:android
```

#### 3. EAS Build で使う場合

expo.dev のプロジェクトの **Environment variables** に `ANDROID_GOOGLE_MAPS_API_KEY` を登録する（`development`・`preview`・`production` の各環境、Visibility は **Sensitive** 以上）。登録後に `npx eas-cli@latest build --platform android --profile development` でビルドし直す。

> 注意: `npx expo start` の開発サーバーは、手元の `.env.local` から `app.config.ts` を評価する。EAS の環境変数は手元に渡らないため、開発サーバーにつないで Android の地図を使うときは、手元の `.env.local` にも `ANDROID_GOOGLE_MAPS_API_KEY` を設定する（2 の手順）。

## トラブルシューティング

### `Cannot connect to the Docker daemon` と出る

Docker Desktop（または OrbStack）が起動していない。アプリを起動してから `supabase start` をやり直す。
Windows で Docker Desktop 自体が起動しない場合は、`wsl --status` で WSL 2 が有効になっているか確認する。

### `supabase start` でポートが使われていると出る

別のプロジェクトのローカル Supabase が同じポート（54321〜）で動いている可能性がある。動いているプロジェクトは `docker ps` のコンテナ名（`supabase_db_<プロジェクト名>` など）で分かる。

```bash
docker ps --format '{{.Names}}' | grep supabase_db   # 動いているプロジェクトを確認
supabase stop --project-id <プロジェクト名>            # そのプロジェクトだけ止める（--all で全部止める）
supabase start
```

止めたプロジェクトのデータは Docker のボリュームに残るので、そのプロジェクトのフォルダで `supabase start` すれば元に戻る。

### アプリ起動時に「EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY が未設定です」と出る

`.env.local` がない、または値が空。[3-2](#3-2-envlocal-に値を記入する) をやり直し、キャッシュを消して開発サーバーを再起動する:

```bash
npx expo start -c
```

> Supabase を使う画面が入るまでは、`.env.local` の設定が漏れていてもアプリは起動し、[動作確認チェックリスト](#5-動作確認チェックリスト)も全部通る。そのため、環境構築から時間がたって、Supabase を使う実装が入ったときに初めてこのエラーが出ることがある。

### アプリから Supabase につながらない

`127.0.0.1` は「その端末自身」を指すので、PC 以外から接続すると届かない。`.env.local` の `EXPO_PUBLIC_SUPABASE_URL` を接続元に合わせて変え、`npx expo start -c` で再起動する。

| 接続元                  | `EXPO_PUBLIC_SUPABASE_URL`                                       |
| ----------------------- | ---------------------------------------------------------------- |
| iOS シミュレーター・Web | `http://127.0.0.1:54321`                                         |
| Android エミュレーター  | `http://10.0.2.2:54321`                                          |
| 実機（Expo Go など）    | `http://<PC の IP アドレス>:54321`（PC とスマホを同じ Wi-Fi に） |

PC の IP アドレスの調べ方:

- **macOS**: `ipconfig getifaddr en0`
- **Windows**: `ipconfig` を実行し、Wi-Fi の「IPv4 アドレス」を見る

> **Windows** で実機から届かない場合は、Windows ファイアウォールでポート 54321 への受信が許可されているか確認する。

### Expo Go で「プロジェクトの SDK と互換性がない」と出る

Expo Go のバージョンがプロジェクトの SDK（58）と合っていない。Expo Go を最新に更新する。

### `npx expo run:android` で Java のバージョンエラーになる

JDK 17 以外が使われている。`java -version` で確認し、`JAVA_HOME` が JDK 17 のフォルダを指しているか確認する。
Windows で環境変数を変えた直後は、PowerShell・VS Code を開き直さないと反映されない。

### `npx expo run:android` が `Expo stopped waiting for the ADB device property/boot query operation to finish` で終わる

ビルド（`BUILD SUCCESSFUL`）のあと、エミュレーターとの通信が時間切れになった状態。初回の長いビルド中に起こりやすい。エミュレーターが起動していること（`adb devices` に `device` と表示される）を確認して、もう一度 `npx expo run:android` を実行する。ビルド済みなのですぐ終わる。

### Windows で `npx expo run:android` がパスの長さのエラーで失敗する

`Filename longer than 260 characters` などと出る場合は、リポジトリを `C:\dev\shimanchu` のような短いパスに clone し直す。

### Windows で `npm run format:check` が全ファイルでエラーになる

改行コードが CRLF になっている。`.gitattributes` が入る前に clone した場合に起こる。次で LF に直す（⚠️ **未コミットの変更は消える**ので、先にコミットするか `git stash` で退避しておく）:

```powershell
git rm --cached -r .
git reset --hard
```

### PowerShell で「スクリプトの実行が無効になっている」と出る

`npx` や `fnm` が実行ポリシーで止められている。次を一度実行する:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### 依存関係がおかしい・ビルドが通らない

```bash
npx expo-doctor          # 問題を診断
npx expo install --fix   # SDK に合わないバージョンを直す
```

それでも直らなければ `node_modules` を消して入れ直す。

**macOS**

```bash
rm -rf node_modules && npm install
```

**Windows**

```powershell
Remove-Item -Recurse -Force node_modules; npm install
```

## 未整備（決まり次第追記）

今はなし。
