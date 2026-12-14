# lemma-cauldron: zkey contribute を enclave 内で実行する最小イメージ。
# ベースイメージ、apk、npm、pip を固定する。PCR はこの入力集合に対して再現する。
FROM node:20.20.2-alpine3.22@sha256:8f47899606d000b0704e992f927fe7335adcd0d6c98851600072fb6e14a13e60

# apk は、直接入れる3つ（python3・py3-pip・socat）だけでなく、それらが連れてくる依存も
# すべて版を固定する。固定していない依存は Alpine の最新が入るので、Alpine 側の更新だけで
# イメージの中身（PCR0・PCR2）が変わる（2026-12-14: libexpat・xz-libs・libffi の更新で
# golden と不一致になった）。
RUN apk add --no-cache \
      python3=3.12.16-r0 \
      python3-pyc=3.12.16-r0 \
      python3-pycache-pyc0=3.12.16-r0 \
      pyc=3.12.16-r0 \
      py3-pip=25.1.1-r0 \
      py3-pip-pyc=25.1.1-r0 \
      py3-packaging=25.0-r0 \
      py3-packaging-pyc=25.0-r0 \
      py3-parsing=3.2.5-r0 \
      py3-parsing-pyc=3.2.5-r0 \
      py3-setuptools=80.9.0-r0 \
      py3-setuptools-pyc=80.9.0-r0 \
      socat=1.8.1.3-r0 \
      gdbm=1.24-r0 \
      libbz2=1.0.8-r6 \
      libexpat=2.11.0-r0 \
      libffi=3.8.3-r0 \
      libncursesw=6.5_p20250503-r0 \
      libpanelw=6.5_p20250503-r0 \
      mpdecimal=4.0.1-r0 \
      ncurses-terminfo-base=6.5_p20250503-r0 \
      readline=8.2.13-r1 \
      sqlite-libs=3.49.2-r1 \
      xz-libs=5.8.5-r0
# 入ったパッケージの一覧（名前-版・ベースイメージの分も含めて 42 個）のハッシュを確かめる。
# 固定の漏れ（依存が増えた・ベースイメージの中身が違う）があれば、計測の前にここで止まる。
RUN [ "$(apk info -v 2>/dev/null | sort | sha256sum | cut -d' ' -f1)" = "7f370cbfe04da1be4193f57c42f7e15f149b56abdbcc7b139f4243c0eaaba7e6" ] \
      || { echo "apk package set differs from the pinned list:" >&2; apk info -v 2>/dev/null | sort >&2; exit 1; }

COPY requirements.txt /tmp/requirements.txt
# --no-compile: pyc はビルド時刻依存のヘッダを持ち再現性を壊すため生成しない
RUN pip3 install --no-cache-dir --no-compile --break-system-packages --require-hashes --only-binary=:all: \
      -r /tmp/requirements.txt

WORKDIR /app
COPY package.json package-lock.json ./
# npm のキャッシュ/ログ(/root/.npm)は実行時刻を含むため同一 RUN で削除する（再現ビルド必須）
RUN npm ci --omit=dev --no-audit --no-fund && rm -rf /root/.npm
ENV PATH="/app/node_modules/.bin:${PATH}"

COPY serve.mjs attest.py entry.sh frame.mjs /app/
RUN chmod +x /app/entry.sh

# 再現ビルド: RUN レイヤーのファイル時刻は wall-clock で残るため、
# 全ファイルを SOURCE_DATE_EPOCH(1700000000) と同一の時刻へ正規化する。
RUN find / -xdev -exec touch -h -t 202311142213.20 {} + || true

ENTRYPOINT ["/app/entry.sh"]
