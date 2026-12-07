<div align="center">
<a href="https://voltagent.dev/">
<img width="1500" height="276" alt="voltagent" src="https://github.com/user-attachments/assets/d9ad69bd-b905-42a3-81af-99a0581348c0" />
</a>

<h3 align="center">
AI Agent Mühendislik Platformu
</h3>

<div align="center">
<a href="../README.md">English</a> | <a href="README-cn-traditional.md">繁體中文</a> | <a href="README-cn-bsc.md">简体中文</a> | <a href="README-jp.md">日本語</a> | <a href="README-kr.md">한국어</a> | Türkçe
</div>

<br/>

<div align="center">
    <a href="https://voltagent.dev">Ana Sayfa</a> |
    <a href="https://voltagent.dev/docs/">Dokümantasyon</a> |
    <a href="https://github.com/voltagent/voltagent/tree/main/examples">Örnekler</a> 
</div>
</div>

<br/>

<div align="center">

[![GitHub issues](https://img.shields.io/github/issues/voltagent/voltagent)](https://github.com/voltagent/voltagent/issues)
[![GitHub pull requests](https://img.shields.io/github/issues-pr/voltagent/voltagent)](https://github.com/voltagent/voltagent/pulls)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Contributor Covenant](https://img.shields.io/badge/Contributor%20Covenant-2.0-4baaaa.svg)](../CODE_OF_CONDUCT.md)
[![npm version](https://img.shields.io/npm/v/@voltagent/core.svg)](https://www.npmjs.com/package/@voltagent/core)

[![npm downloads](https://img.shields.io/npm/dm/@voltagent/core.svg)](https://www.npmjs.com/package/@voltagent/core)
[![Discord](https://img.shields.io/discord/1361559153780195478.svg?label=&logo=discord&logoColor=ffffff&color=7389D8&labelColor=6A7EC2)](https://s.voltagent.dev/discord)
[![Twitter Follow](https://img.shields.io/twitter/follow/voltagent_dev?style=social)](https://x.com/voltagent_dev)

</div>

VoltAgent, iki ana parçadan oluşan uçtan uca bir AI Agent Mühendislik Platformudur:

- **[Açık Kaynak TypeScript Framework'ü](#core-framework)** – Bellek, RAG, Guardrail'ler, Araçlar, MCP, Ses, Workflow ve daha fazlası.
- **[VoltOps Console](#voltops-console)** `Cloud` `Self-Hosted` – Gözlemlenebilirlik, Otomasyon, Dağıtım, Eval'ler, Guardrail'ler, Prompt'lar ve daha fazlası.

Kodun tüm kontrolü sizde olacak şekilde agent'lar geliştirin; üretime hazır görünürlük ve operasyon araçlarıyla yayına alın.

<h2 id="core-framework">Çekirdek TypeScript Framework'ü</h2>

Açık kaynak framework ile istediğiniz AI sağlayıcısına bağlanarak belleğe, araçlara ve çok adımlı workflow'lara sahip akıllı agent'lar geliştirebilirsiniz. Uzmanlaşmış agent'ların bir supervisor koordinasyonunda birlikte çalıştığı gelişmiş çoklu agent sistemleri kurun.

- **[Çekirdek Çalışma Zamanı](https://voltagent.dev/docs/agents/overview/) (`@voltagent/core`)**: Agent'ları tipli roller, araçlar, bellek ve model sağlayıcılarıyla tek bir yerde tanımlayın; her şey düzenli kalsın.
- **[Workflow Motoru](https://voltagent.dev/docs/workflows/overview/)**: Özel kontrol akışlarını elle birbirine bağlamak yerine çok adımlı otomasyonları bildirimsel olarak tanımlayın.
- **[Supervisor'lar ve Alt Agent'lar](https://voltagent.dev/docs/agents/sub-agents/)**: Görevleri yönlendiren ve agent'ları senkron tutan bir supervisor çalışma zamanı altında uzman agent ekipleri çalıştırın.
- **[Araç Kayıt Sistemi](https://voltagent.dev/docs/agents/tools/) ve [MCP](https://voltagent.dev/docs/agents/mcp/)**: Yaşam döngüsü hook'ları ve iptal desteği olan, Zod ile tiplendirilmiş araçlar sunun; ek bağlantı kodu yazmadan [Model Context Protocol](https://modelcontextprotocol.io/) sunucularına bağlanın.
- **[LLM Uyumluluğu](https://voltagent.dev/docs/getting-started/providers-models/)**: Agent mantığını yeniden yazmadan, yalnızca yapılandırmayı değiştirerek OpenAI, Anthropic, Google veya diğer sağlayıcılar arasında geçiş yapın.
- **[Bellek](https://voltagent.dev/docs/agents/memory/overview/)**: Kalıcı bellek adaptörleri bağlayın; agent'lar önemli bağlamı çalışmalar arasında hatırlasın.
- **[Sürdürülebilir Streaming](https://voltagent.dev/docs/agents/resumable-streaming/)**: İstemciler sayfa yenilendikten sonra devam eden stream'e yeniden bağlanıp aynı yanıtı almayı sürdürsün.
- **[Retrieval ve RAG](https://voltagent.dev/docs/rag/overview/)**: Model yanıt vermeden önce veri kaynaklarınızdan bilgi çekmek ve yanıtları bu bilgiye dayandırmak (RAG) için retriever agent'lar ekleyin.
- **[VoltAgent Knowledge Base](https://voltagent.dev/docs/rag/voltagent/)**: Doküman alımı, parçalama, embedding ve arama için yönetilen RAG servisini kullanın.
- **[Ses](https://voltagent.dev/docs/agents/voice/)**: OpenAI, ElevenLabs veya kendi ses sağlayıcılarınızla metinden konuşmaya ve konuşmadan metne özellikleri ekleyin.
- **[Guardrail'ler](https://voltagent.dev/docs/guardrails/overview/)**: İçerik politikalarını ve güvenlik kurallarını uygulamak için agent girdi ve çıktılarını çalışma anında yakalayıp doğrulayın.
- **[Eval'ler](https://voltagent.dev/docs/evals/overview/)**: Agent davranışını ölçmek ve iyileştirmek için eval paketlerini workflow'larınızla birlikte çalıştırın.

#### MCP Sunucusu (@voltagent/mcp-docs-server)

Claude, Cursor veya Windsurf gibi AI destekli kodlama asistanlarında LLM'inize VoltAgent kullanımını öğretmek için `@voltagent/mcp-docs-server` MCP sunucusunu kullanabilirsiniz. Böylece AI asistanları, siz kod yazarken VoltAgent dokümantasyonuna, örneklerine ve değişiklik günlüklerine doğrudan erişebilir.

📖 [MCP dokümantasyon sunucusu nasıl kurulur](https://voltagent.dev/docs/getting-started/mcp-docs-server/)

## 💛 Sponsorlar

|                                                                                                                                                                                                                                                                                             |                                                                                                                                                                                                                                                                  |
| :-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <a href="https://www.testmuai.com"><picture><source media="(prefers-color-scheme: dark)" srcset="https://cdn.voltagent.dev/awesome-repo/testmui/testmuai-white.png"><img alt="TestMu AI" src="https://cdn.voltagent.dev/awesome-repo/testmui/testmuai-black.png" width="425"></picture></a> | [TestMu AI (eski adıyla LambdaTest)](https://www.testmuai.com) modern mühendislik ekipleri için geliştirilmiş, AI odaklı bir bulut test platformudur. Otonom test oluşturma ve hızlı çalıştırmadan AI agent, chatbot ve sesli asistan testlerine kadar her şeyi kapsar. |

## ⚡ Hızlı Başlangıç

`create-voltagent-app` CLI aracıyla saniyeler içinde yeni bir VoltAgent projesi oluşturun:

```bash
npm create voltagent-app@latest
```

Bu komut kurulum boyunca size yol gösterir.

Başlangıç kodunu `src/index.ts` dosyasında göreceksiniz; bu dosya hem bir agent'ı hem de `src/workflows/index.ts` içindeki kapsamlı bir workflow örneğini kaydeder.

```typescript
import { VoltAgent, Agent, Memory } from "@voltagent/core";
import { LibSQLMemoryAdapter } from "@voltagent/libsql";
import { createPinoLogger } from "@voltagent/logger";
import { honoServer } from "@voltagent/server-hono";
import { openai } from "@ai-sdk/openai";
import { expenseApprovalWorkflow } from "./workflows";
import { weatherTool } from "./tools";

// Create a logger instance
const logger = createPinoLogger({
  name: "my-agent-app",
  level: "info",
});

// Optional persistent memory (remove to use default in-memory)
const memory = new Memory({
  storage: new LibSQLMemoryAdapter({ url: "file:./.voltagent/memory.db" }),
});

// A simple, general-purpose agent for the project.
const agent = new Agent({
  name: "my-agent",
  instructions: "A helpful assistant that can check weather and help with various tasks",
  model: openai("gpt-4o-mini"),
  tools: [weatherTool],
  memory,
});

// Initialize VoltAgent with your agent(s) and workflow(s)
new VoltAgent({
  agents: {
    agent,
  },
  workflows: {
    expenseApprovalWorkflow,
  },
  server: honoServer(),
  logger,
});
```

Ardından proje klasörüne geçin ve şunu çalıştırın:

```bash
npm run dev
```

dev komutunu çalıştırdığınızda tsx kodunuzu derleyip çalıştırır. Terminalde VoltAgent sunucusunun açılış mesajını görmelisiniz:

```
══════════════════════════════════════════════════
VOLTAGENT SERVER STARTED SUCCESSFULLY
══════════════════════════════════════════════════
✓ HTTP Server: http://localhost:3141

Test your agents with VoltOps Console: https://console.voltagent.dev
══════════════════════════════════════════════════
```

Agent'ınız artık çalışıyor! Onunla etkileşime geçmek için:

1. Console'u açın: Terminal çıktısındaki [VoltOps LLM Observability Platform](https://console.voltagent.dev) bağlantısına tıklayın (veya tarayıcınıza yapıştırın).
2. Agent'ınızı bulun: VoltOps LLM Observability Platform sayfasında agent'ınızı listede görmelisiniz (ör. "my-agent").
3. Agent ayrıntılarını açın: Agent'ınızın adına tıklayın.
4. Sohbete başlayın: Agent ayrıntı sayfasında sağ alt köşedeki sohbet simgesine tıklayarak sohbet penceresini açın.
5. Mesaj gönderin: "Hello" gibi bir mesaj yazıp Enter'a basın.

[![VoltAgent Demo](https://github.com/user-attachments/assets/26340c6a-be34-48a5-9006-e822bf6098a7)](https://github.com/user-attachments/assets/26340c6a-be34-48a5-9006-e822bf6098a7)

### İlk Workflow'unuzu Çalıştırma

Yeni projenizde güçlü bir workflow motoru da bulunur.

Masraf onayı workflow'u, askıya alma ve devam ettirme özellikleriyle insan onaylı (human-in-the-loop) otomasyonu gösterir:

```typescript
import { createWorkflowChain } from "@voltagent/core";
import { z } from "zod";

export const expenseApprovalWorkflow = createWorkflowChain({
  id: "expense-approval",
  name: "Expense Approval Workflow",
  purpose: "Process expense reports with manager approval for high amounts",

  input: z.object({
    employeeId: z.string(),
    amount: z.number(),
    category: z.string(),
    description: z.string(),
  }),
  result: z.object({
    status: z.enum(["approved", "rejected"]),
    approvedBy: z.string(),
    finalAmount: z.number(),
  }),
})
  // Step 1: Validate expense and check if approval needed
  .andThen({
    id: "check-approval-needed",
    resumeSchema: z.object({
      approved: z.boolean(),
      managerId: z.string(),
      comments: z.string().optional(),
      adjustedAmount: z.number().optional(),
    }),
    execute: async ({ data, suspend, resumeData }) => {
      // If we're resuming with manager's decision
      if (resumeData) {
        return {
          ...data,
          approved: resumeData.approved,
          approvedBy: resumeData.managerId,
          finalAmount: resumeData.adjustedAmount || data.amount,
        };
      }

      // Check if manager approval is needed (expenses over $500)
      if (data.amount > 500) {
        await suspend("Manager approval required", {
          employeeId: data.employeeId,
          requestedAmount: data.amount,
        });
      }

      // Auto-approve small expenses
      return {
        ...data,
        approved: true,
        approvedBy: "system",
        finalAmount: data.amount,
      };
    },
  })
  // Step 2: Process the final decision
  .andThen({
    id: "process-decision",
    execute: async ({ data }) => {
      return {
        status: data.approved ? "approved" : "rejected",
        approvedBy: data.approvedBy,
        finalAmount: data.finalAmount,
      };
    },
  });
```

Hazır gelen `expenseApprovalWorkflow`'u doğrudan VoltOps console üzerinden test edebilirsiniz:

[![expense-approval](https://github.com/user-attachments/assets/3d3ea67b-4ab5-4dc0-932d-cedd92894b18)](https://github.com/user-attachments/assets/3d3ea67b-4ab5-4dc0-932d-cedd92894b18)

1.  **Workflows sayfasına gidin:** Sunucunuzu başlattıktan sonra doğrudan [Workflows sayfasına](https://console.voltagent.dev/workflows) gidin.
2.  **Projenizi seçin:** Proje seçiciden projenizi seçin (ör. "my-agent-app").
3.  **Bulun ve çalıştırın:** Listede **"Expense Approval Workflow"** öğesini göreceksiniz. Üzerine, ardından **"Run"** düğmesine tıklayın.
4.  **Girdi verin:** Workflow, masraf ayrıntılarını içeren bir JSON nesnesi bekler. Otomatik onay için küçük bir masraf deneyin:
    ```json
    {
      "employeeId": "EMP-123",
      "amount": 250,
      "category": "office-supplies",
      "description": "New laptop mouse and keyboard"
    }
    ```
5.  **Sonuçları inceleyin:** Çalışma bittikten sonra her adımın ayrıntılı loglarını inceleyebilir ve nihai çıktıyı doğrudan console'da görebilirsiniz.

## Örnekler

Daha fazla örnek için [examples deposunu](https://github.com/VoltAgent/voltagent/tree/main/examples) ziyaret edin.

- **[Airtable Agent](https://voltagent.dev/recipes-and-guides/airtable-agent)** - VoltOps action'larıyla yeni kayıtlara tepki verin ve güncellemeleri Airtable'a geri yazın.
- **[Slack Agent](https://voltagent.dev/recipes-and-guides/slack-agent)** - Kanal mesajlarını karşılayın ve VoltOps Slack action'larıyla yanıt verin.
- **[VoltAgent ile ChatGPT Uygulaması](https://voltagent.dev/examples/agents/chatgpt-app)** - VoltAgent'ı MCP üzerinden dağıtın ve ChatGPT Apps'e bağlayın.
- **[WhatsApp Sipariş Agent'ı](https://voltagent.dev/examples/agents/whatsapp-ai-agent)** - Yemek siparişlerini doğal konuşmayla yöneten bir WhatsApp chatbot'u geliştirin. ([Kaynak](https://github.com/VoltAgent/voltagent/tree/main/examples/with-whatsapp))
- **[YouTube'dan Blog'a Agent](https://voltagent.dev/examples/agents/youtube-blog-agent)** - MCP araçları kullanan bir supervisor agent ile YouTube videolarını Markdown blog yazılarına dönüştürün. ([Kaynak](https://github.com/VoltAgent/voltagent/tree/main/examples/with-youtube-to-blog))
- **[AI Reklam Üretici Agent](https://voltagent.dev/examples/agents/ai-instagram-ad-agent)** - BrowserBase Stagehand ve Google Gemini AI ile Instagram reklamları üretin. ([Kaynak](https://github.com/VoltAgent/voltagent/tree/main/examples/with-ad-creator))
- **[AI Tarif Üretici Agent](https://voltagent.dev/examples/agents/recipe-generator)** - Malzeme ve tercihlere göre kişiselleştirilmiş yemek önerileri oluşturun. ([Kaynak](https://github.com/VoltAgent/voltagent/tree/main/examples/with-recipe-generator) | [Video](https://youtu.be/KjV1c6AhlfY))
- **[AI Araştırma Asistanı Agent](https://voltagent.dev/examples/agents/research-assistant)** - Kapsamlı raporlar üreten çoklu agent araştırma workflow'u. ([Kaynak](https://github.com/VoltAgent/voltagent/tree/main/examples/with-research-assistant) | [Video](https://youtu.be/j6KAUaoZMy4))

<h2 id="voltops-console">VoltOps Console: LLM Gözlemlenebilirliği - Otomasyon - Dağıtım</h2>

VoltOps Console, VoltAgent'ın platform tarafıdır. Gözlemlenebilirlik, otomasyon ve dağıtım sunar; gerçek zamanlı çalışma izleri, performans metrikleri ve görsel panolarla üretimdeki agent'ları izleyip hata ayıklayabilirsiniz.

🎬 [Canlı Demoyu Deneyin](https://console.voltagent.dev/demo)

📖 [VoltOps Dokümantasyonu](https://voltagent.dev/voltops-llm-observability-docs/)

🚀 [VoltOps Platformu](https://voltagent.dev/voltops-llm-observability/)

### Gözlemlenebilirlik ve İzleme (Tracing)

Ayrıntılı izler ve performans metrikleriyle agent çalışma akışını derinlemesine inceleyin.

<img alt="1" src="https://github.com/user-attachments/assets/21c6d05d-f333-4c61-9218-8862d16110fd" />

### Pano

Tüm agent'larınızın, workflow'larınızın ve sistem performans metriklerinizin kapsamlı bir özetini görün.

<img alt="dashboard" src="https://github.com/user-attachments/assets/c88a5543-219e-4cf0-8f41-14a68ca297fb" />

### Loglar

Her agent etkileşimi ve workflow adımı için ayrıntılı çalışma loglarını takip edin.

![VoltOps Logs](https://cdn.voltagent.dev/console/logs.png)

### Bellek Yönetimi

Agent belleğini, bağlamı ve konuşma geçmişini inceleyip yönetin.

![VoltOps Memory Overview](https://cdn.voltagent.dev/console/memory.png)

### İzler

Agent davranışını anlamak ve performansı iyileştirmek için çalışma izlerinin tamamını analiz edin.

![VoltOps Traces](https://cdn.voltagent.dev/console/traces.png)

### Prompt Oluşturucu

Prompt'ları doğrudan console'da tasarlayın, test edin ve geliştirin.

<img  alt="prompts" src="https://github.com/user-attachments/assets/fb6d71eb-8f81-4443-a494-08c33ec9bcc4" />

### Dağıtım

Tek tıkla GitHub entegrasyonu ve yönetilen altyapıyla agent'larınızı üretime alın.

<img alt="deployment" src="https://github.com/user-attachments/assets/e329ab4b-7464-435a-96cc-90214e8a3cfa" />

📖 [VoltOps Deploy Dokümantasyonu](https://voltagent.dev/docs/deployment/voltops/)

### Tetikleyiciler ve Aksiyonlar

Dış olaylara tepki vermek için agent workflow'larını webhook'lar, zamanlamalar ve özel tetikleyicilerle otomatikleştirin.

<img width="1277"  alt="triggers" src="https://github.com/user-attachments/assets/67e36934-2eb5-4cf1-94f8-3057d805ef65" />

### Monitoring

Sistemin genelinde agent sağlığını, performans metriklerini ve kaynak kullanımını izleyin.

<img  alt="monitoring" src="https://github.com/user-attachments/assets/1fd1151f-5ee4-4c7c-8ec7-29874e37c48f" />

### Guardrail'ler

Agent'ların belirlenen sınırlar içinde çalışması için güvenlik sınırları ve içerik filtreleri kurun.

<img  alt="guardrails" src="https://github.com/user-attachments/assets/52bd51f0-944e-4202-9f54-7bb2e0e2d1f6" />

### Eval'ler

Agent davranışını, doğruluğunu ve performansını benchmark'lara karşı test etmek için değerlendirme paketleri çalıştırın.

<img  alt="evals" src="https://github.com/user-attachments/assets/510cc180-2661-4973-a48f-074d4703d90b" />

### RAG (Bilgi Tabanı)

Yerleşik retrieval-augmented generation özellikleriyle agent'larınızı bilgi kaynaklarına bağlayın.

<img  alt="rag" src="https://github.com/user-attachments/assets/a6c2f668-7ad1-4fb6-b67f-654335285f1e" />

## VoltAgent'ı Öğrenme

- **[İnteraktif eğitimle başlayın](https://voltagent.dev/tutorial/introduction/)** ve AI agent geliştirmenin temellerini öğrenin.
- **[Dokümantasyon](https://voltagent.dev/docs/)**: Rehberleri, kavramları ve eğitimleri inceleyin.
- **[Örnekler](https://github.com/voltagent/voltagent/tree/main/examples)**: Uygulamalı örnekleri keşfedin.
- **[Blog](https://voltagent.dev/blog/)**: Teknik içerikler ve en iyi uygulamalar hakkında daha fazlasını okuyun.

## Katkıda Bulunma

Katkılarınızı bekliyoruz! Lütfen [katkı rehberimize](../CONTRIBUTING.md) göz atın. Sorularınız ve tartışmalar için [Discord](https://s.voltagent.dev/discord) sunucumuza katılın.

## Katkıda Bulunanlara ♥️ Teşekkürler

İster bir eklenti geliştirmiş, ister bir issue açmış, ister pull request göndermiş, ister Discord veya GitHub Discussions'ta birine yardım etmiş olun; VoltAgent yolculuğunda yer alan herkese çok teşekkürler.

VoltAgent bir topluluk emeğidir ve sizin gibi insanlar sayesinde gelişmeye devam ediyor.

![Contributors](https://contrib.rocks/image?repo=voltagent/voltagent&max=500&columns=20&anon=1)

## Lisans

MIT Lisansı ile lisanslanmıştır. Telif Hakkı © 2026-present VoltAgent.
