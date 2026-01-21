# WayRest Build Guide - Part 9: Email Notifications (Mailtrap)

> **Navigation**: Part 9 of 10 | Prev: PART_08_PAYMENT.md | Next: PART_10_TESTING.md

---

## Phase 10: Email Notifications

### Objective
Send email notifications for bookings and payments using Mailtrap for testing.

### 10.1 Verify Mail Configuration

Ensure application.yml has the Mailtrap settings:
```yaml
spring:
  mail:
    host: sandbox.smtp.mailtrap.io
    port: 2525
    username: ${MAILTRAP_USERNAME:ce2fa73ec829bd}
    password: ${MAILTRAP_PASSWORD:3e5ff53d252b99}
    protocol: smtp
    properties:
      mail:
        smtp:
          auth: true
          starttls:
            enable: true
```

### 10.2 Create EmailService

**src/main/java/com/wayrest/notification/EmailService.java**
```java
package com.wayrest.notification;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {
    
    private final JavaMailSender mailSender;
    private static final String FROM_EMAIL = "noreply@wayrest.com";
    
    public void sendSimpleEmail(String to, String subject, String body) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(FROM_EMAIL);
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);
            
            mailSender.send(message);
            log.info("Simple email sent to: {}", to);
        } catch (Exception e) {
            log.error("Failed to send simple email to: {}", to, e);
        }
    }
    
    public void sendHtmlEmail(String to, String subject, String htmlBody) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setFrom(FROM_EMAIL);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(htmlBody, true);
            
            mailSender.send(message);
            log.info("HTML email sent to: {}", to);
        } catch (MessagingException e) {
            log.error("Failed to send HTML email to: {}", to, e);
        }
    }
}
```

### 10.3 Create NotificationService

**src/main/java/com/wayrest/notification/NotificationService.java**
```java
package com.wayrest.notification;

import com.wayrest.booking.Booking;
import com.wayrest.payment.Payment;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {
    
    private final EmailService emailService;
    private static final DateTimeFormatter DATE_FORMAT = 
        DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");
    
    @Async
    public void sendBookingConfirmation(Booking booking) {
        String subject = "WayRest - Booking Confirmed #" + 
            booking.getId().toString().substring(0, 8).toUpperCase();
        
        String listingTitle = booking.getCharger() != null 
            ? booking.getCharger().getTitle() 
            : booking.getSpace().getTitle();
        
        String listingAddress = booking.getCharger() != null 
            ? booking.getCharger().getAddress() + ", " + booking.getCharger().getCity()
            : booking.getSpace().getAddress() + ", " + booking.getSpace().getCity();
        
        String body = String.format("""
            <html>
            <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: #10B981; color: white; padding: 20px; text-align: center;">
                    <h1 style="margin: 0;">⚡ WayRest</h1>
                </div>
                
                <div style="padding: 30px;">
                    <h2 style="color: #10B981;">Booking Confirmed! ✅</h2>
                    <p>Dear %s,</p>
                    <p>Your booking has been confirmed successfully.</p>
                    
                    <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="margin-top: 0; color: #333;">Booking Details</h3>
                        <table style="width: 100%%; border-collapse: collapse;">
                            <tr>
                                <td style="padding: 8px 0; color: #666;">Booking ID:</td>
                                <td style="padding: 8px 0; font-weight: bold;">%s</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; color: #666;">Type:</td>
                                <td style="padding: 8px 0;">%s</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; color: #666;">Listing:</td>
                                <td style="padding: 8px 0;">%s</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; color: #666;">Address:</td>
                                <td style="padding: 8px 0;">%s</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; color: #666;">Start:</td>
                                <td style="padding: 8px 0;">%s</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; color: #666;">End:</td>
                                <td style="padding: 8px 0;">%s</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; color: #666; border-top: 1px solid #ddd;">Amount:</td>
                                <td style="padding: 8px 0; font-weight: bold; font-size: 18px; color: #10B981; border-top: 1px solid #ddd;">₹%s</td>
                            </tr>
                        </table>
                    </div>
                    
                    <p style="color: #666; font-size: 14px;">
                        Please arrive on time and have a great experience!
                    </p>
                    
                    <p>Thank you for using WayRest!</p>
                    <p style="color: #888;">Team WayRest</p>
                </div>
                
                <div style="background: #f5f5f5; padding: 15px; text-align: center; font-size: 12px; color: #888;">
                    © 2025 WayRest. All rights reserved.
                </div>
            </body>
            </html>
            """,
            booking.getUser().getName(),
            booking.getId().toString().substring(0, 8).toUpperCase(),
            booking.getBookingType(),
            listingTitle,
            listingAddress,
            booking.getStartTime().format(DATE_FORMAT),
            booking.getEndTime().format(DATE_FORMAT),
            booking.getTotalAmount()
        );
        
        emailService.sendHtmlEmail(booking.getUser().getEmail(), subject, body);
        log.info("Booking confirmation email sent for booking: {}", booking.getId());
    }
    
    @Async
    public void sendPaymentReceipt(Payment payment) {
        Booking booking = payment.getBooking();
        String subject = "WayRest - Payment Receipt #" + 
            payment.getId().toString().substring(0, 8).toUpperCase();
        
        String body = String.format("""
            <html>
            <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: #10B981; color: white; padding: 20px; text-align: center;">
                    <h1 style="margin: 0;">⚡ WayRest</h1>
                </div>
                
                <div style="padding: 30px;">
                    <h2 style="color: #10B981;">Payment Successful! 💳</h2>
                    <p>Dear %s,</p>
                    <p>Your payment has been processed successfully.</p>
                    
                    <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="margin-top: 0; color: #333;">Payment Receipt</h3>
                        <table style="width: 100%%; border-collapse: collapse;">
                            <tr>
                                <td style="padding: 8px 0; color: #666;">Receipt ID:</td>
                                <td style="padding: 8px 0; font-weight: bold;">%s</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; color: #666;">Booking ID:</td>
                                <td style="padding: 8px 0;">%s</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; color: #666;">Date:</td>
                                <td style="padding: 8px 0;">%s</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; color: #666; border-top: 1px solid #ddd;">Amount Paid:</td>
                                <td style="padding: 8px 0; font-weight: bold; font-size: 18px; color: #10B981; border-top: 1px solid #ddd;">₹%s</td>
                            </tr>
                        </table>
                    </div>
                    
                    <p style="color: #666; font-size: 14px;">
                        This email serves as your payment receipt. Please keep it for your records.
                    </p>
                    
                    <p>Thank you for your payment!</p>
                    <p style="color: #888;">Team WayRest</p>
                </div>
                
                <div style="background: #f5f5f5; padding: 15px; text-align: center; font-size: 12px; color: #888;">
                    © 2025 WayRest. All rights reserved.
                </div>
            </body>
            </html>
            """,
            booking.getUser().getName(),
            payment.getId().toString().substring(0, 8).toUpperCase(),
            booking.getId().toString().substring(0, 8).toUpperCase(),
            payment.getCreatedAt().format(DATE_FORMAT),
            payment.getAmount()
        );
        
        emailService.sendHtmlEmail(booking.getUser().getEmail(), subject, body);
        log.info("Payment receipt email sent for payment: {}", payment.getId());
    }
    
    @Async
    public void sendBookingCancellation(Booking booking) {
        String subject = "WayRest - Booking Cancelled #" + 
            booking.getId().toString().substring(0, 8).toUpperCase();
        
        String body = String.format("""
            <html>
            <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: #EF4444; color: white; padding: 20px; text-align: center;">
                    <h1 style="margin: 0;">⚡ WayRest</h1>
                </div>
                
                <div style="padding: 30px;">
                    <h2 style="color: #EF4444;">Booking Cancelled ❌</h2>
                    <p>Dear %s,</p>
                    <p>Your booking has been cancelled as requested.</p>
                    
                    <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <p><strong>Booking ID:</strong> %s</p>
                    </div>
                    
                    <p style="color: #666; font-size: 14px;">
                        If you did not request this cancellation, please contact us immediately.
                    </p>
                    
                    <p>We hope to see you again soon!</p>
                    <p style="color: #888;">Team WayRest</p>
                </div>
            </body>
            </html>
            """,
            booking.getUser().getName(),
            booking.getId().toString().substring(0, 8).toUpperCase()
        );
        
        emailService.sendHtmlEmail(booking.getUser().getEmail(), subject, body);
        log.info("Booking cancellation email sent for booking: {}", booking.getId());
    }
    
    @Async
    public void sendWelcomeEmail(String email, String name) {
        String subject = "Welcome to WayRest! ⚡";
        
        String body = String.format("""
            <html>
            <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: #10B981; color: white; padding: 20px; text-align: center;">
                    <h1 style="margin: 0;">⚡ WayRest</h1>
                </div>
                
                <div style="padding: 30px;">
                    <h2>Welcome to WayRest! 🎉</h2>
                    <p>Hi %s,</p>
                    <p>Thank you for joining WayRest - India's premier EV charging marketplace!</p>
                    
                    <h3>What you can do:</h3>
                    <ul>
                        <li>🔌 Find and book EV chargers near you</li>
                        <li>🏠 List your home charger for P2P sharing</li>
                        <li>📍 Discover spaces for EV station setup</li>
                        <li>💼 Partner with space owners</li>
                    </ul>
                    
                    <p>Start exploring now!</p>
                    <p style="color: #888;">Team WayRest</p>
                </div>
            </body>
            </html>
            """, name);
        
        emailService.sendHtmlEmail(email, subject, body);
        log.info("Welcome email sent to: {}", email);
    }
}
```

### 10.4 Update BookingService for Cancellation Email

Add to **BookingService.java** cancelBooking method:
```java
// After setting status to CANCELLED
notificationService.sendBookingCancellation(booking);
```

And add the dependency:
```java
private final NotificationService notificationService;
```

### 10.5 Verify Async is Enabled

Ensure WayRestApplication.java has `@EnableAsync`:
```java
@SpringBootApplication
@EnableAsync
public class WayRestApplication {
    // ...
}
```

### Testing with Mailtrap

1. Go to https://mailtrap.io
2. Sign in to your account
3. Navigate to Email Testing → Inboxes
4. Select your inbox to view received emails
5. Emails sent from the application will appear here

### Phase 10 Verification
- [ ] Booking confirmation email sent on booking confirm
- [ ] Payment receipt email sent on payment success
- [ ] Cancellation email sent on booking cancel
- [ ] Emails visible in Mailtrap inbox
- [ ] HTML formatting renders correctly

---

## Next Steps
Proceed to **PART_10_TESTING.md** for Phase 11: Testing & Documentation.
