package net.mounir.orderservice.entities;

import jakarta.persistence.*;
import lombok.*;
import net.mounir.orderservice.enums.OrderState;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "orders")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Order {
    @Id
    private String id;
    private LocalDate date;
    @Enumerated(EnumType.STRING)
    private OrderState state;
    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, fetch = FetchType.EAGER)
    @Builder.Default
    private List<ProductItem> productItems = new ArrayList<>();

    public double getTotal() {
        return productItems.stream().mapToDouble(ProductItem::getAmount).sum();
    }
}
