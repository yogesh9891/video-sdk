import { useWindowDimensions, ScrollView } from 'react-native'
import React from 'react'
import COLORS from '../../constants/Colors'
import RenderHtml from 'react-native-render-html';
import { useAnalytics } from '../../hooks/useAnalytics';
import CommonHeader from '../../components/commonHeader';
import FONTS from '../../constants/Fonts';

const refundPolicyHtml = `
<section style="padding: 16px;">
  <h1 style="font-size: 24px; font-weight: bold; margin-bottom: 16px; color: ${COLORS.BLACK};">Refund Policy for Vedic Meet Website/App</h1>
  
  <p style="font-size: 18px; margin-bottom: 16px;">
    <span style="font-weight: 600; font-size: 18px;">Last Updated:</span> July 12, 2024
  </p>
  
  <div style="height: 1px; background-color: #E0E0E0; margin: 16px 0;"></div>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    This Refund Policy ("Policy") explains when and how you may receive a refund for services
    purchased on the Vedic Meet website ("Website") or mobile application ("App") (collectively, the
    "Platform").
  </p>
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    <span style="font-weight: 600;">Refund Policy:</span> once we verify the refund request we will credit the refund to original payment method within 6-7 days
  </p>
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    <span style="font-weight: 600;">Please note:</span> These terms are separate from the Terms of Use, which govern your overall use
    of the Platform.
  </p>
  
  <div style="height: 1px; background-color: #E0E0E0; margin: 16px 0;"></div>
  
  <h2 style="font-size: 20px; font-weight: bold; margin-top: 16px; margin-bottom: 12px; color: ${COLORS.BLACK};">1. Eligibility for Refunds</h2>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    Generally, no refunds will be given once your order for a consultation or report has reached the
    "processing" stage (where a consultant is assigned). We encourage you to carefully review your
    order details before confirming your purchase or connecting with the consultant or astrologer.
  </p>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    However, there are limited exceptions:
  </p>
  
  <ol style="padding-left: 20px; margin-bottom: 16px;">
    <li style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
      <span style="font-weight: 600;">Cancellation within 60 Minutes: </span>If you wish to cancel an order before it's processed
      (consultant is not assigned), you may contact customer care within 60 minutes of making
      the payment. The decision to grant a refund will be at the sole discretion of Vedic Meet.
    </li>
    <li style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
      <span style="font-weight: 600;">Technical Issues: </span>If you experience technical issues on the Platform that prevent your
      request from being processed (e.g., consultant delays due to website/app malfunctions),
      you may be eligible for a refund.
    </li>
    <li style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
      <span style="font-weight: 600;">Incorrect Information Provided: </span>If you provide incorrect information during registration
      and this error prevents the service from being delivered (e.g., wrong contact number for
      "Call with Consultant" feature), you may be eligible for a refund. However, you are
      responsible for double-checking all details before submitting your request. We
      recommend contacting customer care within 60 minutes of the service being performed
      to request a correction.
    </li>
  </ol>
  
  <div style="height: 1px; background-color: #E0E0E0; margin: 16px 0;"></div>
  
  <h2 style="font-size: 20px; font-weight: bold; margin-top: 16px; margin-bottom: 12px; color: ${COLORS.BLACK};">2. Services Not Covered by Refunds</h2>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    Refunds will not be provided for the following:
  </p>
  
  <ol style="padding-left: 20px; margin-bottom: 16px;">
    <li style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
      <span style="font-weight: 600;">Unsatisfactory Outcomes: </span>The services we provide are not intended to replace
      medical or emotional treatment. Vedic Meet is not responsible for the actual effects of
      astrological remedies on human health. You acknowledge that using these services is
      your choice and we are not liable for any outcomes.
    </li>
    <li style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
      <span style="font-weight: 600;">Missed Calls: </span>If you choose the "Call/Chat/Video Call with Consultant" feature, ensure
      your contact number has good reception and answer the call when it comes in. Refunds
      will not be granted for connected calls.
    </li>
    <li style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
      <span style="font-weight: 600;">Processing Fees: </span>Any processing fees deducted by the bank or payment gateway
      during the transaction will not be refunded.
    </li>
    <li style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
      <span style="font-weight: 600;">Server Issues: </span>If the Website or payment gateway experiences server problems
      (slowness, failure, timeouts), please check your bank statement before making another
      payment.
    </li>
  </ol>
  
  <div style="height: 1px; background-color: #E0E0E0; margin: 16px 0;"></div>
  
  <h2 style="font-size: 20px; font-weight: bold; margin-top: 16px; margin-bottom: 12px; color: ${COLORS.BLACK};">3. Multiple Payments</h2>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    If you accidentally make multiple payments for the same order, Vedic Meet will refund the extra
    payments in full, without deducting any transaction charges.
  </p>
  
  <div style="height: 1px; background-color: #E0E0E0; margin: 16px 0;"></div>
  
  <h2 style="font-size: 20px; font-weight: bold; margin-top: 16px; margin-bottom: 12px; color: ${COLORS.BLACK};">4. Order Cancellation by Vedic Meet</h2>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    Vedic Meet reserves the right to cancel orders at its discretion for various reasons, such as
    service unavailability, incorrect pricing information, or other issues. If your order is canceled after
    you've already paid, the amount you paid for the booking will be refunded.
  </p>
  
  <div style="height: 1px; background-color: #E0E0E0; margin: 16px 0;"></div>
  
  <h2 style="font-size: 20px; font-weight: bold; margin-top: 16px; margin-bottom: 12px; color: ${COLORS.BLACK};">5. Contact Us</h2>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    For any refund inquiries, please contact Vedic Meet customer care through Website/App.
  </p>
  
  <div style="height: 1px; background-color: #E0E0E0; margin: 16px 0;"></div>
  
  <h2 style="font-size: 20px; font-weight: bold; margin-top: 16px; margin-bottom: 12px; color: ${COLORS.BLACK};">6. Disclaimer</h2>
  
  <p style="font-size: 16px; line-height: 24px; margin-bottom: 12px; color: ${COLORS.BLACK};">
    Vedic Meet makes no warranties about the services provided. The information and data
    contained on the Platform is for entertainment and informational purposes only. Consultants are
    independent contractors and Vedic Meet does not guarantee the accuracy or effectiveness of
    their advice.
  </p>
</section>
`;

const RefundPolicyScreen = ({ navigation }) => {
  const { logEvent } = useAnalytics("Refund_Policy_Screen");
  const { width } = useWindowDimensions();

  
  return (
    <>
      <CommonHeader navigation={navigation} title="Refund Policy" shouldGoBack={true} />

      <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 10, marginHorizontal: 24, marginBottom: 20 }}>
        <RenderHtml
          baseStyle={{
            color: COLORS.BLACK,
            fontFamily: FONTS.FONT_REGULAR
          }}
          contentWidth={width}
          source={{ html: refundPolicyHtml }}
          tagsStyles={{
            h1: { color: COLORS.BLACK, marginBottom: 16, fontSize: 24, fontWeight: 'bold' },
            h2: { color: COLORS.BLACK, marginTop: 16, marginBottom: 12, fontSize: 20, fontWeight: 'bold' },
            p: { color: COLORS.BLACK, marginBottom: 12, fontSize: 16, lineHeight: 24 },
            li: { color: COLORS.BLACK, fontSize: 16, lineHeight: 24, marginBottom: 12 },
            ol: { marginBottom: 16, paddingLeft: 20 }
          }}
        />
      </ScrollView>
    </>

  )
}

export default RefundPolicyScreen