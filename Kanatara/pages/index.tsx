import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";

const moduleCards = [
  {
    title: "知识学习",
    description: "轻松韩语，步看得见。",
    href: "/ladder",
    image: "/images/illust-knowledge.png",
    bg: "bg-warm-pink",
    borderColor: "border-warm-salmon/40",
  },
  {
    title: "漂流瓶笺",
    description: "邂逅陌生，传递心债。",
    href: "/vocab",
    image: "/images/illust-bottle.png",
    bg: "bg-warm-orange",
    borderColor: "border-warm-orange-deep/40",
  },
  {
    title: "AI智能交互",
    description: "智能对话，随时陪伴。",
    href: "/assistant",
    image: "/images/illust-ai.png",
    bg: "bg-warm-mint-light",
    borderColor: "border-warm-mint/40",
  },
  {
    title: "兴趣社区",
    description: "遇见同好，分享日常。",
    href: "/tasks",
    image: "/images/illust-community.png",
    bg: "bg-[#E0DAF0]",
    borderColor: "border-[#C8C2DE]/40",
  },
];

const stats = [
  { number: "100+", label: "真题资源", desc: "汇集多年 TOPIK 考试题目与音频", circleBg: "bg-warm-peach/30" },
  { number: "AI驱动", label: "智能反馈", desc: "六种学习模式，个性化学习体验", circleBg: "bg-warm-mint-light/40" },
  { number: "社区", label: "每日任务", desc: "积分系统激励，与伙伴共同进步", circleBg: "bg-warm-orange/30" },
];

const HomePage = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  return (
    <div className="min-h-screen bg-warm-bg">
      <main className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">

        {/* --- Hero Section --- */}
        <section className="relative flex flex-col items-center text-center pt-16 pb-8 overflow-visible">
          {/* Decorative elements matching Figma layout */}

          {/* Top-center-right: large peach circle */}
          <div className="absolute top-18 right-[78%] w-12 h-12 animate-float hidden md:block" style={{ animationDelay: "0s" }}>
            <Image src="/images/deco-circle-peach.png" alt="" width={48} height={48} className="object-contain" />
          </div>

          {/* Top-left: curvy doodle */}
          <div className="absolute top-[30%] left-[17%] w-10 h-10 hidden md:block">
            <Image src="/images/deco-curl-dark-1.png" alt="" width={40} height={40} className="object-contain" />
          </div>

          {/* Left: mint circle */}
          <div className="absolute top-[55%] left-[5%] w-10 h-10 animate-float hidden md:block" style={{ animationDelay: "0.4s" }}>
            <Image src="/images/deco-circle-mint.png" alt="" width={40} height={40} className="object-contain" />
          </div>

          {/* Center-left: small peach/orange dot */}
          <div className="absolute top-[20%] left-[85%] w-5 h-5 animate-float hidden md:block" style={{ animationDelay: "0.6s" }}>
            <Image src="/images/deco-circle-peach-sm.png" alt="" width={20} height={20} className="object-contain" />
          </div>

          {/* Sparkle strokes at top-right of 站 */}
          <div className="absolute top-[14%] right-[33%] w-3 h-3 hidden md:block" style={{ transform: "rotate(-8deg)" }}>
            <Image src="/images/deco-stroke-1.png" alt="" width={16} height={16} className="object-contain" />
          </div>
          <div className="absolute top-[17%] right-[31.5%] w-4 h-3 hidden md:block" style={{ transform: "rotate(-10deg)" }}>
            <Image src="/images/deco-stroke-2.png" alt="" width={16} height={11} className="object-contain" />
          </div>
          <div className="absolute top-[22%] right-[31.5%] w-4 h-3 hidden md:block" style={{ transform: "rotate(5deg)" }}>
            <Image src="/images/deco-stroke-3.png" alt="" width={16} height={12} className="object-contain" />
          </div>
          {/* Small mint dot next to sparkle */}
          <div className="absolute top-[20%] right-[35%] w-3 h-3 hidden md:block">
            <Image src="/images/deco-circle-mint.png" alt="" width={12} height={12} className="object-contain" />
          </div>


          {/* Top small pink dot */}
          <div className="absolute top-10 left-[22%] w-3 h-3 rounded-full bg-warm-pink hidden md:block" />

          {/* Orange dot (20x20) right of buttons */}
          <div className="absolute top-[82%] right-[18%] w-5 h-5 rounded-full bg-[#FED9A9] hidden md:block" />

          {/* Small orange dot near top of left curl */}
          <div className="absolute top-[45%] left-[16%] w-[11px] h-[11px] rounded-full bg-[#FED9A9] hidden md:block" />

          {/* Small mint dot below-right of left curl */}
          <div className="absolute top-[77%] left-[21.5%] w-3 h-3 rounded-full bg-[#C7D9D5] hidden md:block" />

          <div
            className={`space-y-4 max-w-lg transition-all duration-700 ${isVisible ? "animate-fade-in-up" : "opacity-0 translate-y-5"}`}
            style={{ animationFillMode: "both" }}
          >
            <h1 className="text-3xl md:text-4xl font-bold text-warm-text tracking-tight leading-tight">
              韩语学习实验站
            </h1>
            <p className="text-xl md:text-2xl font-medium text-warm-text-sub/70">
              한국어 학습 실습장
            </p>
            <p className="text-warm-text-sub/60 text-sm leading-relaxed max-w-md mx-auto">
              全方位韩语学习平台，集梯度课程、真题练习、词汇积累、视频精赏、社区任务与 AI 助手为一体，助力你快速提升韩语水平。
            </p>

            <div className="relative flex justify-center gap-3 pt-2">
              <Link
                href="/exam"
                className="px-6 py-2.5 rounded-md bg-[#E2A946] text-white font-medium text-sm hover:bg-[#D49B38] hover:shadow-md transition-all duration-300 active:scale-95"
              >
                开始练习
              </Link>
              <Link
                href="/user"
                className="px-6 py-2.5 rounded-md bg-white border border-warm-peach/60 text-warm-text-sub font-medium text-sm hover:border-warm-salmon hover:shadow-md transition-all duration-300 active:scale-95"
              >
                个人中心
              </Link>
              {/* Curl doodle left of 开始练习 */}
              <div className="absolute -left-12 top-1/2 -translate-y-1/4 hidden md:block">
                <Image src="/images/deco-curl-btn-left.png" alt="" width={38} height={18} className="object-contain" />
              </div>
              {/* Curl doodle right of 个人中心 */}
              <div className="absolute -right-12 top-1/2 -translate-y-1/4 hidden md:block">
                <Image src="/images/deco-curl-btn-right.png" alt="" width={42} height={20} className="object-contain" />
              </div>
            </div>
          </div>
        </section>

        {/* --- Korean Banner: 배우기 시작해요! --- */}
        <section
          className={`flex justify-center transition-all duration-700 ${isVisible ? "animate-fade-in-up" : "opacity-0 translate-y-5"}`}
          style={{ animationDelay: "0.3s", animationFillMode: "both" }}
        >
          <div className="relative px-8 py-2">
            <Image
              src="/images/text-korean-banner.png"
              alt="배우기 시작해요!"
              width={460}
              height={70}
              className="object-contain"
              priority
            />
          </div>
        </section>

        {/* --- Module Cards 2x2 Grid --- */}
        <section
          className={`transition-all duration-700 ${isVisible ? "animate-fade-in-up" : "opacity-0 translate-y-5"}`}
          style={{ animationDelay: "0.5s", animationFillMode: "both" }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {moduleCards.map((card, index) => (
              <Link key={card.href} href={card.href}>
                <div
                  className={`group relative ${card.bg} rounded-[24px] p-8 sm:p-10 h-[240px] sm:h-[280px] overflow-hidden hover:-translate-y-1 transition-all duration-300 cursor-pointer`}
                  style={{
                    boxShadow: "0px 10px 30px rgba(0, 0, 0, 0.08)",
                    animationDelay: `${0.6 + index * 0.1}s`,
                    animationFillMode: "both",
                  }}
                >
                  <div className="relative z-10">
                    <h3 className="text-xl font-extrabold text-warm-text mb-2">
                      {card.title}
                    </h3>
                    <p className="text-sm text-warm-text-sub/70">
                      {card.description}
                    </p>
                  </div>

                  <div className="absolute bottom-3 right-3 w-[155px] h-[175px] sm:w-[175px] sm:h-[200px] opacity-90 group-hover:scale-110 transition-transform duration-500">
                    <Image
                      src={card.image}
                      alt={card.title}
                      fill
                      sizes="175px"
                      className="object-contain object-bottom-right"
                    />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* --- Stats Bar --- */}
        <section
          className={`bg-white rounded-[24px] py-8 px-6 md:px-12 transition-all duration-700 ${isVisible ? "animate-fade-in-up" : "opacity-0 translate-y-5"}`}
          style={{ boxShadow: "0px 10px 30px rgba(0, 0, 0, 0.06)", animationDelay: "0.9s", animationFillMode: "both" }}
        >
          <div className="flex flex-col md:flex-row md:justify-between gap-10 md:gap-20">
            {stats.map((feature, index) => (
              <div key={index} className="flex-1 space-y-1.5 group">
                <div className="relative inline-flex items-center">
                  <div className={`absolute -left-3 -top-2 w-11 h-11 rounded-full ${feature.circleBg}`} />
                  <span className="relative text-2xl font-extrabold text-warm-text group-hover:text-warm-salmon transition-colors duration-300">
                    {feature.number}
                  </span>
                </div>
                <h3 className="font-bold text-warm-text text-sm">
                  {feature.label}
                </h3>
                <p className="text-warm-text-sub/60 text-xs">
                  {feature.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

      </main>
    </div>
  );
};

export default HomePage;
