import "dotenv/config";

import { eq, sql } from "drizzle-orm";
import { db } from "../src/db";
import { cards, decks, users } from "../src/db/schema";
import { hashPassword } from "../src/lib/auth/password";
import { isValidEmail, isValidPassword } from "../src/lib/auth/validation";
import { normalizeEmail } from "../src/lib/email";

type DemoCard = {
  front: string;
  reading: string | null;
  back: string;
  example: string;
  exampleVi: string;
  dueInDays: number;
};

type DemoDeck = {
  name: string;
  cards: DemoCard[];
};

const DAY_MS = 24 * 60 * 60 * 1000;

const DEMO_DECKS: DemoDeck[] = [
  {
    name: "Kính ngữ và công sở",
    cards: [
      {
        front: "拝見する",
        reading: "はいけんする",
        back: "Xem, đọc (khiêm nhường ngữ của 見る)",
        example: "お送りいただいた資料を拝見しました。",
        exampleVi: "Tôi đã xem tài liệu mà anh/chị gửi.",
        dueInDays: 0,
      },
      {
        front: "承知しました",
        reading: "しょうちしました",
        back: "Đã hiểu, xin nhận lời (cách đáp lịch sự trong công việc)",
        example: "その件は承知しました。",
        exampleVi: "Việc đó tôi đã nắm rõ.",
        dueInDays: 0,
      },
      {
        front: "恐れ入りますが",
        reading: "おそれいりますが",
        back: "Xin lỗi, phiền anh/chị (cách nói lịch sự)",
        example: "恐れ入りますが、資料をご確認いただけますか。",
        exampleVi: "Phiền anh/chị kiểm tra tài liệu giúp tôi được không?",
        dueInDays: 0,
      },
      {
        front: "お世話になっております",
        reading: "おせわになっております",
        back: "Cảm ơn anh/chị đã luôn hỗ trợ (lời chào trong email, điện thoại công việc)",
        example: "いつもお世話になっております。",
        exampleVi: "Tôi luôn nhận được sự hỗ trợ của anh/chị.",
        dueInDays: 0,
      },
      {
        front: "差し支えなければ",
        reading: "さしつかえなければ",
        back: "Nếu không có gì bất tiện",
        example: "差し支えなければ、ご連絡先を教えていただけますか。",
        exampleVi:
          "Nếu không phiền, anh/chị cho tôi xin thông tin liên hệ được không?",
        dueInDays: 0,
      },
      {
        front: "お手数をおかけします",
        reading: "おてすうをおかけします",
        back: "Xin lỗi vì đã làm phiền anh/chị",
        example: "お手数をおかけしますが、ご返信をお願いいたします。",
        exampleVi: "Xin lỗi đã làm phiền, mong anh/chị hồi âm.",
        dueInDays: 0,
      },
      {
        front: "ご査収ください",
        reading: "ごさしゅうください",
        back: "Xin vui lòng kiểm tra và nhận (tài liệu, hàng hóa)",
        example: "契約書を添付しましたので、ご査収ください。",
        exampleVi: "Tôi đã đính kèm hợp đồng, xin anh/chị kiểm tra và tiếp nhận.",
        dueInDays: 0,
      },
      {
        front: "申し訳ございません",
        reading: "もうしわけございません",
        back: "Thành thật xin lỗi (cách nói lịch sự)",
        example: "ご連絡が遅くなり、申し訳ございません。",
        exampleVi: "Xin lỗi vì đã liên lạc chậm trễ.",
        dueInDays: 3,
      },
      {
        front: "ご検討いただけますと幸いです",
        reading: "ごけんとういただけますとさいわいです",
        back: "Rất mong anh/chị xem xét",
        example: "ご提案をご検討いただけますと幸いです。",
        exampleVi: "Rất mong anh/chị xem xét đề xuất.",
        dueInDays: 3,
      },
      {
        front: "恐縮ですが",
        reading: "きょうしゅくですが",
        back: "Xin lỗi vì phải phiền, nhưng...",
        example: "恐縮ですが、会議の時間を変更していただけますか。",
        exampleVi:
          "Xin lỗi vì phải phiền, anh/chị đổi giờ họp giúp tôi được không?",
        dueInDays: 3,
      },
      {
        front: "確認させていただきます",
        reading: "かくにんさせていただきます",
        back: "Cho phép tôi được xác nhận",
        example: "内容を確認させていただきます。",
        exampleVi: "Tôi xin phép xác nhận nội dung.",
        dueInDays: 3,
      },
      {
        front: "よろしくお願いいたします",
        reading: "よろしくおねがいいたします",
        back: "Mong anh/chị giúp đỡ (cách nói lịch sự)",
        example: "今後ともよろしくお願いいたします。",
        exampleVi: "Mong anh/chị tiếp tục giúp đỡ.",
        dueInDays: 3,
      },
    ],
  },
  {
    name: "Đời sống hằng ngày",
    cards: [
      {
        front: "ありがとうございます",
        reading: null,
        back: "Cảm ơn (cách nói lịch sự)",
        example: "手伝ってくれて、ありがとうございます。",
        exampleVi: "Cảm ơn bạn đã giúp tôi.",
        dueInDays: 0,
      },
      {
        front: "いただきます",
        reading: null,
        back: "Tôi xin phép dùng bữa (nói trước khi ăn)",
        example: "では、いただきます。",
        exampleVi: "Vậy tôi xin phép dùng bữa.",
        dueInDays: 0,
      },
      {
        front: "ごちそうさまでした",
        reading: null,
        back: "Cảm ơn vì bữa ăn (nói sau khi ăn)",
        example: "とてもおいしかったです。ごちそうさまでした。",
        exampleVi: "Rất ngon. Cảm ơn vì bữa ăn.",
        dueInDays: 0,
      },
      {
        front: "買い物",
        reading: "かいもの",
        back: "Mua sắm",
        example: "週末にスーパーで買い物をします。",
        exampleVi: "Cuối tuần tôi đi mua sắm ở siêu thị.",
        dueInDays: 0,
      },
      {
        front: "洗濯",
        reading: "せんたく",
        back: "Giặt giũ",
        example: "天気がいいので洗濯をします。",
        exampleVi: "Thời tiết đẹp nên tôi giặt giũ.",
        dueInDays: 0,
      },
      {
        front: "掃除",
        reading: "そうじ",
        back: "Dọn dẹp",
        example: "毎朝部屋を掃除します。",
        exampleVi: "Mỗi sáng tôi dọn phòng.",
        dueInDays: 0,
      },
      {
        front: "寝坊",
        reading: "ねぼう",
        back: "Dậy muộn",
        example: "今朝は寝坊してしまいました。",
        exampleVi: "Sáng nay tôi lỡ ngủ dậy muộn.",
        dueInDays: 0,
      },
      {
        front: "散歩",
        reading: "さんぽ",
        back: "Đi dạo",
        example: "夕食の後で公園を散歩します。",
        exampleVi: "Sau bữa tối tôi đi dạo ở công viên.",
        dueInDays: 3,
      },
      {
        front: "約束",
        reading: "やくそく",
        back: "Lời hẹn, cuộc hẹn",
        example: "友達と駅で会う約束をしました。",
        exampleVi: "Tôi đã hẹn gặp bạn ở ga.",
        dueInDays: 3,
      },
      {
        front: "準備",
        reading: "じゅんび",
        back: "Sự chuẩn bị",
        example: "旅行の準備がまだ終わっていません。",
        exampleVi: "Tôi vẫn chưa chuẩn bị xong cho chuyến du lịch.",
        dueInDays: 3,
      },
      {
        front: "忘れ物",
        reading: "わすれもの",
        back: "Đồ bỏ quên",
        example: "電車に忘れ物をしてしまいました。",
        exampleVi: "Tôi lỡ để quên đồ trên tàu.",
        dueInDays: 3,
      },
      {
        front: "気をつけて",
        reading: "きをつけて",
        back: "Hãy cẩn thận, nhớ giữ sức",
        example: "道が混んでいるので、気をつけてください。",
        exampleVi: "Đường đông nên anh/chị nhớ cẩn thận.",
        dueInDays: 3,
      },
    ],
  },
];

async function findOrCreateDemoUser(
  email: string,
  password: string,
): Promise<string> {
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(sql`lower(btrim(${users.email})) = ${email}`)
    .limit(1);

  if (existing) {
    console.log("Tài khoản demo đã tồn tại, giữ nguyên mật khẩu hiện tại.");
    return existing.id;
  }

  const passwordHash = await hashPassword(password);
  const [created] = await db
    .insert(users)
    .values({ email, passwordHash })
    .returning({ id: users.id });

  console.log("Đã tạo tài khoản demo.");
  return created.id;
}

async function recreateDemoDecks(userId: string): Promise<void> {
  const now = Date.now();

  await db.transaction(async (tx) => {
    await tx.delete(decks).where(eq(decks.userId, userId));

    for (const deck of DEMO_DECKS) {
      const [createdDeck] = await tx
        .insert(decks)
        .values({ userId, name: deck.name })
        .returning({ id: decks.id });

      await tx.insert(cards).values(
        deck.cards.map((card) => ({
          deckId: createdDeck.id,
          front: card.front,
          reading: card.reading,
          back: card.back,
          example: card.example,
          exampleVi: card.exampleVi,
          intervalDays: card.dueInDays,
          repetitions: card.dueInDays > 0 ? 1 : 0,
          dueAt: new Date(now + card.dueInDays * DAY_MS),
        })),
      );
    }
  });
}

async function main(): Promise<void> {
  const rawEmail = process.env.DEMO_USER_EMAIL;
  const password = process.env.DEMO_USER_PASSWORD;

  if (!rawEmail?.trim()) {
    throw new Error("Thiếu biến môi trường DEMO_USER_EMAIL.");
  }
  if (!password) {
    throw new Error("Thiếu biến môi trường DEMO_USER_PASSWORD.");
  }

  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) {
    throw new Error("DEMO_USER_EMAIL không hợp lệ.");
  }
  if (!isValidPassword(password)) {
    throw new Error("DEMO_USER_PASSWORD phải có độ dài từ 8 đến 72 ký tự.");
  }

  const userId = await findOrCreateDemoUser(email, password);
  await recreateDemoDecks(userId);

  console.log("Đã tạo lại dữ liệu mẫu: 2 deck, 24 thẻ, 14 thẻ đến hạn.");
}

void main()
  .catch((error: unknown) => {
    console.error(
      "Seed tài khoản demo thất bại:",
      error instanceof Error ? error.message : "Lỗi không xác định",
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$client.end();
  });
