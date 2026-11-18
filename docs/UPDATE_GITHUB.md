# Mac에서 기존 GitHub 저장소에 전체 통합본 반영하기

이 문서는 **이전에 `SubscriptionNote_GitHub_Integrated_Review` 폴더에서 `git init` 후 GitHub에 push**한 경우를 위한 절차입니다.

1. ChatGPT에서 `subscriptionnote_final.zip`을 다운로드하여 `~/Downloads/`에 저장합니다.
2. Mac 터미널에서 아래 명령을 순서대로 실행합니다.

```bash
cd ~/Downloads
unzip -o subscriptionnote_final.zip
rsync -av --exclude='.git/' ~/Downloads/subscriptionnote/ ~/Downloads/SubscriptionNote_GitHub_Integrated_Review/
cd ~/Downloads/SubscriptionNote_GitHub_Integrated_Review
node tests/offer-matcher.test.cjs
node tests/backend-discounts.test.cjs
node tests/deploy.test.cjs
node scripts/build-site.cjs
node scripts/check-build.cjs
git status
git add .
git commit -m "Finish demo core and reproducible deployment"
git push
```

3. GitHub의 `https://github.com/Jimmy145123/subscriptionnote`에 들어가 다음 파일이 보이는지 확인합니다.
   - `README.md`
   - `netlify.toml`
   - `scripts/build-site.cjs`
   - `backend/Code.gs`
   - `backend/TA_SETUP.gs`
   - `js/offer-matcher.js`
   - `tests/`
   - `.github/workflows/build-check.yml`

**주의:** `git init`, `git remote add origin`을 다시 실행하지 마세요. `git push`가 실패하면 `git remote -v`로 기존 저장소 URL이 정확한지 확인합니다.

**중요:** 기존 운영 Netlify 사이트는 아직 자동으로 바뀌지 않습니다. 현재 사이트는 그대로 둔 채 새 Netlify 테스트 사이트를 만들어 GitHub `main`을 연결해 검증하는 편이 안전합니다.

**다운로드 위치가 다르다면** 위 `~/Downloads/` 경로를 실제 압축파일 위치에 맞게 바꿉니다.
