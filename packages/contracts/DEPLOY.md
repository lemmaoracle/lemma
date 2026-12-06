# コントラクトのデプロイ

コア3コントラクト（`LemmaRegistry` / `LemmaRelay` / `LemmaProofSettlement`）は
`script/Deploy.s.sol` でまとめてデプロイする。

## Unichain Sepolia (chain ID 1301)

### 1. 鍵を用意する

Unichain Sepolia の ETH を持つアカウントの秘密鍵を `PRIVATE_KEY` に入れる。

```bash
cd packages/contracts
export PRIVATE_KEY=0x...
```

`.env` に書いてもよい（`.gitignore` 済み）。

### 2. デプロイする（Blockscout で検証）

```bash
pnpm deploy:unichainSepolia
```

実行されるコマンド:

```bash
forge script script/Deploy.s.sol \
  --rpc-url unichain_sepolia \
  --broadcast \
  --verify --verifier blockscout \
  --verifier-url https://unichain-sepolia.blockscout.com/api/
```

### 3. アドレスを控える

デプロイ結果は `broadcast/Deploy.s.sol/1301/run-latest.json` に入る。
コンソールにも3つのアドレスが出力される。

### 4. 権限を設定する（必要なら）

- `LemmaRelay.addAuthorizedSender(address)` — リレーを許可する送信者
- `LemmaProofSettlement.addAuthorizedCaller(address)` — proof を settle できる caller

デフォルトではデプロイしたアカウント（owner）だけが許可されている。

## ブロードキャスト前の確認

```bash
forge script script/Deploy.s.sol --rpc-url unichain_sepolia
```

`--broadcast` を付けなければシミュレーションだけ実行される。
