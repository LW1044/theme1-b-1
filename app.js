// HTMLの読み込み完了後に、各ボタンのクリック処理を登録する。
document.addEventListener("DOMContentLoaded", () => {
  // 前に使った名前の一覧をlocalStorageから取得する。データがない場合は空の配列を使う。
  const savedNames = JSON.parse(
    localStorage.getItem("savedNames") || "[]"
  );

  // 名前入力欄を取得する。
  const nameInput = document.querySelector("#name-input");

  // 前に使った名前を選択する欄を取得する。
  const savedNameSelect = document.querySelector("#saveName");

  // 保存済みの名前が存在するか判定する。
  const hasSavedNames = savedNames.length > 0;

  // 名前履歴表示エリアを取得する。
  const nameHistory = document.querySelector(".name-history");

  // 保存済み名前がある場合だけ選択欄を表示する。
  if (nameHistory && hasSavedNames) {
    nameHistory.hidden = false;
  }

  // 保存済み名前を選択欄に追加する。
  if (savedNameSelect) {
    savedNames.forEach((savedName) => {
      // 名前ごとに選択肢を作り、プルダウンに追加する。
      const option = document.createElement("option");
      option.value = savedName;
      option.textContent = savedName;
      savedNameSelect.appendChild(option);
    });

    // 選択した名前を入力欄へ反映する。
    savedNameSelect.addEventListener("change", () => {
      if (nameInput) {
        nameInput.value = savedNameSelect.value;
      }
    });
  }

  // kids.htmlでは、index.htmlでsessionStorageに保存した入力者名を表示する。
  // sessionStorageは、ブラウザーのタブを閉じるまで使う一時的な保存場所。
  const greetingName = document.querySelector('[data-field="UserName"]');
  if (greetingName) {
    const UserName = sessionStorage.getItem("UserName") || "";
    greetingName.textContent = UserName;
  }

  // 今日を含む週の月曜日を求め、そこから月曜日から日曜日までの日付を作る。
  const today = new Date();
  const monday = new Date(today);
  // getDay()は日曜を0、月曜を1として返すため、月曜始まりになるようずらす。
  const offsetFromMonday = (today.getDay() + 6) % 7;
  monday.setDate(today.getDate() - offsetFromMonday);

  // HTML内の日ごとの要素IDと、週の曜日の順番を対応させる。
  const dayIds = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

  // 曜日ごとに日付と献立情報をまとめたデータを作る。
  const weeklyMealPlans = dayIds.map((dayId, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);

    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();

    const mealDate =
      `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

    return {
      dayId,
      mealDate,
      needsMeal: null,
      mealMenu: ""
    };
  });

  // 今日の日付をYYYY-MM-DD形式にする。月は0始まりなので1を足し、桁数もそろえる。
const todayMealDate =
  `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

// mom.htmlとkids.htmlの日付欄に、各曜日の日付を表示する。
weeklyMealPlans.forEach((plan) => {
  const dayElement = document.querySelector(`#day-${plan.dayId}`);

  const mealDateElement = dayElement
    ? dayElement.querySelector('[data-field="mealDate"]')
    : null;

  if (mealDateElement) {
    const [, month, day] = plan.mealDate.split("-");
    mealDateElement.textContent = `${month}/${day}`;
  }

  // 今日の行に目印を付ける。クラスはCSS、data属性は画面上の判定に使える。
  if (dayElement && plan.mealDate === todayMealDate) {
    dayElement.classList.add("is-today");
    dayElement.dataset.today = "true";
  }
});

  // 献立入力や参加予定を復元するため、保存済みデータを読み込む。
  const UserName = sessionStorage.getItem("UserName") || "";

  // 家族の参加予定と、日付ごとの献立をそれぞれlocalStorageから取得する。
  const savedMealPlans = JSON.parse(
    localStorage.getItem("mealPlansByUserAndDate") || "[]"
  );

  const savedMealMenus = JSON.parse(
    localStorage.getItem("mealMenusByDate") || "[]"
  );

  // 1週間分を順に確認し、保存済み献立の表示や入力時の保存を設定する。
  weeklyMealPlans.forEach((plan) => {
    const dayElement = document.querySelector(`#day-${plan.dayId}`);
    // 対応する曜日の行がHTMLにない場合は、この曜日の処理を飛ばす。
    if (!dayElement) return;

    // 日付が一致する保存データを探し、なければ空欄にする。
    const savedMenu = savedMealMenus.find(
      (item) => item.mealDate === plan.mealDate
    );

    plan.mealMenu = savedMenu ? savedMenu.mealMenu : "";

    const mealMenuElement = dayElement.querySelector(
      '[data-field="mealMenu"]'
    );

    if (!mealMenuElement) return;

    // mom画面では、入力欄を保存済みの値で埋め、入力のたびに保存する。
    if (
      document.body.dataset.page === "mom" &&
      mealMenuElement.tagName === "INPUT"
    ) {
      mealMenuElement.value = plan.mealMenu;

      // 保存完了メッセージを入力欄の隣に用意する。最初は非表示にする。
      const saveStatusElement = document.createElement("span");
      saveStatusElement.textContent = "保存しました";
      saveStatusElement.setAttribute("role", "status");
      saveStatusElement.setAttribute("aria-live", "polite");
      saveStatusElement.hidden = true;
      mealMenuElement.insertAdjacentElement("afterend", saveStatusElement);

      // メッセージを消すタイマーと、表示待ちの変更があるかを記録する。
      let saveStatusTimeout;
      let hasPendingChanges = false;

      // 入力欄の編集が確定したとき、保存済みメッセージを2秒間表示する。
      const showSavedStatus = () => {
        // 変更が保存されていないときは、メッセージを表示しない。
        if (!hasPendingChanges) return;

        hasPendingChanges = false;
        saveStatusElement.hidden = false;
        window.clearTimeout(saveStatusTimeout);
        saveStatusTimeout = window.setTimeout(() => {
          saveStatusElement.hidden = true;
        }, 2000);
      };

      // 文字が入力されるたびに、画面の値を献立データへ反映して保存する。
      mealMenuElement.addEventListener("input", () => {
        // 入力中は完了メッセージを隠し、前回の非表示タイマーを取り消す。
        saveStatusElement.hidden = true;
        window.clearTimeout(saveStatusTimeout);

        plan.mealMenu = mealMenuElement.value;

        // 同じ日付のデータがあれば置き換え、なければ新しく追加する。
        const existingIndex = savedMealMenus.findIndex(
          (item) => item.mealDate === plan.mealDate
        );

        const menuPlan = {
          mealDate: plan.mealDate,
          mealMenu: plan.mealMenu
        };

        if (existingIndex >= 0) {
          savedMealMenus[existingIndex] = menuPlan;
        } else {
          savedMealMenus.push(menuPlan);
        }

        // 配列をJSON文字列にして保存する。次回ページを開いたときに復元できる。
        localStorage.setItem(
          "mealMenusByDate",
          JSON.stringify(savedMealMenus)
        );

        hasPendingChanges = true;
      });

      // 入力欄から移動したときは、編集が終わったとみなして完了表示を出す。
      mealMenuElement.addEventListener("blur", showSavedStatus);
      // Enterでも編集を確定できるようにする。日本語変換中のEnterは除外する。
      mealMenuElement.addEventListener("keydown", (event) => {
        if (
          event.key === "Enter" &&
          !event.isComposing &&
          event.keyCode !== 229
        ) {
          showSavedStatus();
        }
      });
    // kids画面では、入力欄ではなく文字として献立を表示する。
    } else if (document.body.dataset.page === "kids") {
      mealMenuElement.textContent = plan.mealMenu || "未定";
    }
  });

  // mom.html用: 日ごとに家族の参加予定と、食事不要の人数を表示する。
  if (document.body.dataset.page === "mom") {
    // 参加予定を表示するためのHTMLテンプレートを取得する。
    const memberPlanTemplate = document.querySelector("#member-plan");

    weeklyMealPlans.forEach((plan) => {
      const dayElement = document.querySelector(`#day-${plan.dayId}`);
      if (!dayElement) return;

      const memberList = dayElement.querySelector(".member-list");

      // 画面を再描画するときに同じ予定が重複しないよう、一覧を空にする。
      if (memberList) {
        memberList.replaceChildren();
      }

      // この日付に該当する家族の予定だけを取り出す。
      const plansForDate = savedMealPlans.filter(
        (item) => item.mealDate === plan.mealDate
      );

      plansForDate.forEach((savedPlan) => {
        let memberPlan;

        if (memberPlanTemplate) {
          // HTMLテンプレートを複製し、名前・食事予定・備考を埋める。
          memberPlan = memberPlanTemplate.content.cloneNode(true);

          memberPlan.querySelector(
            '[data-field="UserName"]'
          ).textContent = savedPlan.UserName || "名前なし";

          const needsMeal = memberPlan.querySelector(
            '[data-field="needsMeal"]'
          );

          if (needsMeal) {
            needsMeal.textContent =
              savedPlan.needsMeal === true
                ? "家で食べる"
                : savedPlan.needsMeal === false
                  ? "食事不要"
                  : "無回答";
          }

          const mealNote = memberPlan.querySelector(
            '[data-field="mealNote"]'
          );

          if (mealNote) {
            mealNote.textContent = savedPlan.mealNote
              ? `備考：${savedPlan.mealNote}`
              : "";
          }
        } else {
          // テンプレートがない場合は、テキストだけの一覧項目を作る。
          memberPlan = document.createElement("li");

          const planText =
            savedPlan.needsMeal === true
              ? "家で食べる"
              : savedPlan.needsMeal === false
                ? "食事不要"
                : "無回答";

          memberPlan.textContent =
            `${savedPlan.UserName || "名前なし"}：${planText}` +
            `${savedPlan.mealNote ? `（備考：${savedPlan.mealNote}）` : ""}`;
        }

        if (memberList) {
          memberList.appendChild(memberPlan);
        }
      });

      // needsMealがfalse（食事不要）の予定だけ数える。
      const noMealCount = plansForDate.filter(
        (item) => item.needsMeal === false
      ).length;

      const noMealCountElement = dayElement.querySelector(
        '[data-field="noMealCount"]'
      );

      if (noMealCountElement) {
        noMealCountElement.textContent = String(noMealCount);
      }
    });
  }

  // kids.html用: 保存済みの入力を戻し、完了ボタンで参加予定を保存する。
  if (document.body.dataset.page === "kids") {
    // 保存済みデータを復元する。
    weeklyMealPlans.forEach((plan) => {
      const dayElement = document.querySelector(`#day-${plan.dayId}`);
      if (!dayElement) return;

      // ログイン中の名前と日付の両方が一致する予定を探す。
      const savedPlan = savedMealPlans.find(
        (item) =>
          item.UserName === UserName &&
          item.mealDate === plan.mealDate
      );

      if (savedPlan) {
        const mealNote = dayElement.querySelector(
          '[data-field="mealNote"]'
        );

        if (mealNote) {
          mealNote.value = savedPlan.mealNote || "";
        }

        // 回答済みの場合、値が一致するラジオボタンを選択状態に戻す。
        if (savedPlan.needsMeal !== null) {
          const needsMealInput = dayElement.querySelector(
            `[data-field="needsMeal"][value="${savedPlan.needsMeal}"]`
          );

          if (needsMealInput) {
            needsMealInput.checked = true;
          }
        }
      }
    });

    // 完了ボタンが押されたら、1週間分の参加予定と備考を保存する。
    const addButton = document.getElementById("add-button");

    if (addButton) {
      addButton.addEventListener("click", () => {
        weeklyMealPlans.forEach((plan) => {
          const dayElement = document.querySelector(`#day-${plan.dayId}`);
          if (!dayElement) return;

          const checkedNeedsMeal = dayElement.querySelector(
            '[data-field="needsMeal"]:checked'
          );

          const mealNoteInput = dayElement.querySelector(
            '[data-field="mealNote"]'
          );

          // 選択値の文字列をtrue/falseに変換する。未選択ならnullにする。
          const needsMeal = checkedNeedsMeal
            ? checkedNeedsMeal.value === "true"
            : null;

          const mealNote = mealNoteInput
            ? mealNoteInput.value
            : "";

          // 同じ人・同じ日付の登録があれば更新し、なければ追加する。
          const existingIndex = savedMealPlans.findIndex(
            (item) =>
              item.UserName === UserName &&
              item.mealDate === plan.mealDate
          );

          const mealPlan = {
            UserName,
            mealDate: plan.mealDate,
            needsMeal,
            mealNote
          };

          if (existingIndex >= 0) {
            savedMealPlans[existingIndex] = mealPlan;
          } else {
            savedMealPlans.push(mealPlan);
          }
        });

        localStorage.setItem(
          "mealPlansByUserAndDate",
          JSON.stringify(savedMealPlans)
        );

        // 保存日時を表示し、登録完了のダイアログを開く。
        const registrationDialog =
          document.getElementById("registration-dialog");

        const savedAtElement =
          document.getElementById("registration-saved-at");

        if (savedAtElement) {
          savedAtElement.textContent =
            new Date().toLocaleString("ja-JP");
        }

        if (
          registrationDialog &&
          typeof registrationDialog.showModal === "function"
        ) {
          registrationDialog.showModal();
        }
      });
    }

    // 完了ダイアログのOKボタンで最初の画面へ戻る。
    const okButton = document.querySelector(".registration-ok");

    if (okButton) {
      okButton.addEventListener("click", () => {
        window.location.href = "index.html";
      });
    }
  }

  // kids画面・mom画面で共通して使う、名前履歴の保存処理。
  const saveUserName = (UserName) => {
    // 空の名前は履歴に登録しない。
    if (!UserName) return;

    // 同じ名前を重複登録せず、初めての名前だけ保存する。
    if (!savedNames.includes(UserName)) {
      savedNames.push(UserName);

      localStorage.setItem(
        "savedNames",
        JSON.stringify(savedNames)
      );
    }
  };

  // 「作ってもらう」ボタン: 名前と役割を保存してkids.htmlへ移動する。
  const kidsButtons = document.querySelectorAll(
    "#kids-button, .kids-button"
  );

  kidsButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const UserName = nameInput
        ? nameInput.value.trim()
        : "";

      // 名前を保存する。
      saveUserName(UserName);

      sessionStorage.setItem("UserName", UserName);
      sessionStorage.setItem("UserRole", "kids");

      window.location.href = "kids.html";
    });
  });

  // 「作る」ボタン: 名前と役割を保存してmom.htmlへ移動する。
  const momButtons = document.querySelectorAll(
    "#mom-button, .mom-button"
  );

  momButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const UserName = nameInput
        ? nameInput.value.trim()
        : "";

      // 名前を保存する。
      saveUserName(UserName);

      sessionStorage.setItem("UserName", UserName);
      sessionStorage.setItem("UserRole", "mom");

      window.location.href = "mom.html";
    });
  });
});