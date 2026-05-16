import { useWindowDimensions, ScrollView } from 'react-native'
import React from 'react'
import COLORS from '../../constants/Colors'
import RenderHtml from 'react-native-render-html';
import { useAnalytics } from '../../hooks/useAnalytics';
import CommonHeader from '../../components/commonHeader';
import FONTS from '../../constants/Fonts';

const aboutUsHtml = `
<section style="padding: 16px;">
  <h1 style="font-size: 24px; font-weight: bold; margin-bottom: 16px; color: #C92F38; border-bottom: 1px solid #C92F38; padding-bottom: 8px;">Vedic Meet</h1>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    We don't just offer temporary fixes or short-term relief. Our goal is to provide permanent solutions so the same problems don't come back. Using Vedic knowledge, we offer practical and effective remedies for your issues.
  </p>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    We help you with everyday challenges and support you until your issues are fully resolved. At Vedic Meet, you can find answers to all your problems. By guiding you through Vedic remedies and wisdom, we help you overcome your problems in the best possible way. That's why our tagline is "Your Problem, Our Solution."
  </p>
  
  <div style="height: 1px; background-color: #E0E0E0; margin: 16px 0;"></div>
  
  <h2 style="font-size: 20px; font-weight: bold; margin-top: 16px; margin-bottom: 12px; color: ${COLORS.BLACK}; border-bottom: 1px solid #64748b; padding-bottom: 8px;">About</h2>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    <span style="font-weight: 600;">Our Vision:</span> To provide permanent solutions through Vedic wisdom, ensuring that problems don't recur and helping individuals achieve lasting peace and fulfillment.
  </p>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    <span style="font-weight: 600;">Our Mission:</span> To combine ancient Vedic knowledge with modern technology, offering practical remedies and expert guidance to help people overcome life's challenges permanently.
  </p>
  
  <div style="height: 4px; background-color: #F3F3F6; margin: 20px 0;"></div>
  
  <h2 style="font-size: 20px; font-weight: bold; margin-top: 16px; margin-bottom: 12px; color: ${COLORS.BLACK}; border-bottom: 1px solid #64748b; padding-bottom: 8px;">Brand Story</h2>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK}; text-align: justify;">
    We created Vedic Meet because we saw people struggling with problems and not finding the right solutions. Our goal isn't just to talk to people; we want to make sure their problems don't keep coming back. Life is tough, but we want to help you avoid repeating the same struggles.
  </p>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK}; text-align: justify;">
    After a lot of observation and discussions, we came up with this idea that we believe will really help people. We understand people's pain and realize that the solutions being offered weren't always working in the long run.
  </p>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK}; text-align: justify;">
    So, we decided to bring in consultants who guide you based on Vedic scriptures and provide practical remedies. Our team members have tackled various problems and found solutions that have helped them permanently overcome those issues.
  </p>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK}; text-align: justify;">
    We've spent a lot of time researching to make sure every part of our platform is just right. Whether it's our Vedic remedies, Vedic meditation, Vastu Compass, or our consultants and community, each one is important and serves a special purpose.
  </p>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK}; text-align: justify;">
    For example, our Vedic meditation isn't just any old meditation. We've tested different mantras to see which ones work best for different problems. And our Vastu Compass? It's the first of its kind in India and helps you see if your home is vastu compliant or not.
  </p>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK}; text-align: justify;">
    Then there's our Vedic remedies. These aren't just random fixes – they're based on years of research and hard work. We've looked through Shastra, Vedas and Puranas, and talked to experts to find solutions that really work for you.
    <br />Every part of our platform is made to help you solve problems and move forward without getting stuck in the same old problem.
  </p>
  
  <div style="background-color: #f3f3f6; padding: 20px; margin: 20px 0; border-radius: 12px;">
    <h3 style="font-size: 18px; font-weight: 600; margin-bottom: 12px; color: #C92F38; text-align: center;">How We Operate</h3>
    <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK}; text-align: justify;">
      At Vedic Meet, we believe in being professional, ethical, and always putting our customers first. Our consultants are experienced and dedicated to solving your problems.
      <br /><br />Unlike others, we don't drag out issues that can be fixed quickly. We combine the best practices of Vedic traditions with modern customer service to give you the best experience.
    </p>
  </div>
  
  <div style="background-color: #f3f3f6; padding: 20px; margin: 20px 0; border-radius: 12px;">
    <h3 style="font-size: 18px; font-weight: 600; margin-bottom: 12px; color: #C92F38; text-align: center;">Whom We Serve</h3>
    <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK}; text-align: justify;">
      Our target audience is anyone who is facing daily life challenges and wants guidance through Vedic practices.
      <br /><br />Whether you are dealing with depression, career related problems, relationship problems, marriage issues, exams failures, family issues, finance, or health concerns, Vedic Meet is here to help you.
    </p>
  </div>
  
  <div style="height: 1px; background-color: #E0E0E0; margin: 16px 0;"></div>
  
  <h2 style="font-size: 20px; font-weight: bold; margin-top: 16px; margin-bottom: 12px; color: ${COLORS.BLACK}; border-bottom: 1px solid #64748b; padding-bottom: 8px;">What We Offer</h2>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    <span style="font-weight: 600;">1) Astrology, Consultations & Tarot Guidance:</span> Vedic Meet offers a variety of Vedic consultations and guidance tools:
  </p>
  
  <ul style="padding-left: 20px; margin-bottom: 16px;">
    <li style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
      <span style="font-weight: 600; color: #C92F38;">Astrology:</span> Learn about your life's path and future possibilities.
    </li>
    <li style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
      <span style="font-weight: 600; color: #C92F38;">Numerology:</span> Get insights into your personality and life events.
    </li>
    <li style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
      <span style="font-weight: 600; color: #C92F38;">Tarot:</span> Seek guidance and clarity through Tarot readings.
    </li>
    <li style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
      <span style="font-weight: 600; color: #C92F38;">Reiki:</span> Experience the healing energy of Reiki for balance and wellness.
    </li>
    <li style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
      <span style="font-weight: 600; color: #C92F38;">Vastu:</span> Make sure your home is in harmony with Vastu principles.
    </li>
    <li style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
      <span style="font-weight: 600; color: #C92F38;">Graphology:</span> Discover what your handwriting reveals about your personality.
    </li>
    <li style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
      <span style="font-weight: 600; color: #C92F38;">Palmistry:</span> Understand what the lines on your palm say about your destiny.
    </li>
  </ul>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    <span style="font-weight: 600;">2) Reminders:</span> To help you stay consistent with your practices, you can set reminders within the app to follow the suggested Vedic remedies, ensuring timely adherence.
  </p>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    <span style="font-weight: 600;">3) Community Support:</span> Our platform provides direct solutions through expert consultations, but it also empowers you to engage with a supportive community. You can discuss your issues anonymously with others who might have similar experiences, sometimes solving problems without needing paid consultations.
  </p>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    <span style="font-weight: 600;">4) Calm Music:</span> Meditation Music: Additionally, our music section offers calm and stress release meditation music to help you release stress instantly.
  </p>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    <span style="font-weight: 600;">5) Vedic Meditation:</span> We also offer India's first Vedic mantra meditation, helping you relieve daily and momentary stress. It offers different Vedic mantra meditation for different problems.
  </p>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    <span style="font-weight: 600;">6) Vastu Compass:</span> Vedic Meet features a unique Vastu Compass, a world-first tool that provides a comprehensive home report and identifies potential issues caused by improper vastu.
  </p>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    <span style="font-weight: 600;">7) Daily Insights:</span> Users can also explore daily horoscopes, relationship compatibility checks, and generate Kundli to gain deeper insights into their lives.
  </p>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    <span style="font-weight: 600;">8) Explore Section:</span> Our explore section is filled with daily content and various ways to tackle everyday challenges.
  </p>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: #4A4A4A;">
    At Vedic Meet, we combine ancient wisdom with modern technology to provide a complete approach to problem-solving, making your journey smoother and more fulfilling. That's why our tagline is "Your Problem, Our Solution."
  </p>
  
  <div style="background-color: #f3f3f6; padding: 20px; margin: 20px 0; border-radius: 12px;">
    <h3 style="font-size: 18px; font-weight: 600; margin-bottom: 12px; color: #C92F38; text-align: center;">How We Serve</h3>
    <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK}; text-align: justify;">
      We offer professional and friendly consultations, making sure every client feels comfortable and heard. Our customer service continues even after the consultation, with ongoing support and follow-ups to ensure you benefit from our advice.
    </p>
  </div>
  
  <div style="background-color: #f3f3f6; padding: 20px; margin: 20px 0; border-radius: 12px;">
    <h3 style="font-size: 18px; font-weight: 600; margin-bottom: 12px; color: #C92F38; text-align: center;">When We Serve</h3>
    <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK}; text-align: justify;">
      Vedic Meet services are available 24/7 for our precious customers and people. Feel free to contact us anytime, and we will assist you quickly.
    </p>
  </div>
</section>
`;

const AboutUsScreen = ({ navigation }) => {
  const { width } = useWindowDimensions();

  
  return (
    <>
      <CommonHeader navigation={navigation} title="About Us" shouldGoBack={true} />

      <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 10, marginHorizontal: 24, marginBottom: 20 }}>
        <RenderHtml
          baseStyle={{
            color: COLORS.BLACK,
            fontFamily: FONTS.FONT_REGULAR
          }}
          contentWidth={width}
          source={{ html: aboutUsHtml }}
          tagsStyles={{
            h1: { color: '#C92F38', marginBottom: 16, fontSize: 24, fontWeight: 'bold' },
            h2: { color: COLORS.BLACK, marginTop: 16, marginBottom: 12, fontSize: 20, fontWeight: 'bold' },
            h3: { color: '#C92F38', marginBottom: 12, fontSize: 18, fontWeight: '600' },
            p: { color: COLORS.BLACK, marginBottom: 12, fontSize: 16, lineHeight: 24 },
            li: { color: COLORS.BLACK, fontSize: 16, lineHeight: 24, marginBottom: 12 },
            ul: { marginBottom: 16, paddingLeft: 20 }
          }}
        />
      </ScrollView>
    </>

  )
}

export default AboutUsScreen